import type { Request, Response } from 'express';
import { z } from 'zod';
import { RELIGIOUS_AREAS } from '../src/types/rag.js';
import {
  auditBrain,
  deepQuery,
  deleteBook,
  exportMemory,
  importMemory,
  ingestBatch,
  loadBookChunks,
  loadCatalog,
  loadGraph,
} from '../serverlib/services/ragService.js';
import {
  cloudAudit,
  cloudBook,
  cloudCatalog,
  cloudDelete,
  cloudExportBook,
  cloudGraph,
  cloudImport,
  cloudIngest,
  cloudPending,
  cloudPrepare,
  cloudQuery,
  isCloudBrain,
  isQuotaError,
  QUOTA_MESSAGE,
} from '../serverlib/services/ragCloud.js';
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../serverlib/middleware/auth.js';
import { DescribeSchema, describeBook } from '../serverlib/services/ragDescribeService.js';
import { getFalange } from '../serverlib/services/falangeService.js';
import { logger } from '../serverlib/services/logger.js';

const TraditionEnum = z.enum(RELIGIOUS_AREAS);

const IngestItemSchema = z.object({
  title: z.string().min(2, 'Título obrigatório').max(200),
  author: z.string().max(150).optional(),
  edition: z.string().max(100).optional(),
  language: z.string().max(30).optional().default('pt-BR'),
  tradition: TraditionEnum,
  secondaryTraditions: z.array(TraditionEnum).max(5).optional(),
  sourceKind: z.enum(['obra_integral', 'trecho', 'resumo']).optional().default('obra_integral'),
  epistemicDefault: z
    .enum(['expressao_autor', 'interpretacao_tradicao', 'interpretacao_academica'])
    .optional()
    .default('expressao_autor'),
  content: z.string().min(40, 'Conteúdo muito curto (mínimo 40 caracteres)').max(5_000_000),
  notes: z.string().max(1000).optional(),
  generateEmbeddings: z.boolean().optional().default(false),
});

const IngestBatchSchema = z.object({
  batchId: z.string().max(80).optional(),
  items: z.array(IngestItemSchema).min(1).max(20),
});

const QuerySchema = z.object({
  query: z.string().min(2).max(1000),
  traditions: z.array(TraditionEnum).optional(),
  limit: z.number().int().min(1).max(20).optional().default(8),
  useAiSynthesis: z.boolean().optional().default(false),
});

const DeleteSchema = z.object({
  bookId: z.string().regex(/^[a-zA-Z0-9_-]{3,80}$/),
});

/**
 * Em produção (ou quando FIREBASE_SERVICE_ACCOUNT_BASE64 está configurado),
 * protege leituras com requireAuth e mutações com requireAdmin.
 * Em ambiente local/preview ainda sem Firebase independente, permite uso local
 * sinalizado explicitamente via `localPreviewMode: true`.
 */
async function authorizeRag(
  req: Request,
  res: Response,
  mode: 'read' | 'admin'
): Promise<{ ok: boolean; localPreviewMode: boolean }> {
  const isProd = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
  const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);
  const hasAdminConfig = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64);

  if (isProd || hasAdminConfig) {
    const authReq = req as AuthenticatedRequest;
    const ok = mode === 'admin' ? await requireAdmin(authReq, res) : await requireAuth(authReq, res);
    return { ok, localPreviewMode: false };
  }

  if (isTest) {
    return { ok: true, localPreviewMode: true };
  }

  return { ok: true, localPreviewMode: true };
}

const loadCatalogEntry = (cloud: boolean, bookId: string) => (cloud ? undefined : loadCatalog().find((b) => b.bookId === bookId));

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  const cloud = isCloudBrain();
  const action = String(req.query?.action || req.body?.action || 'status');

  try {
    if (req.method === 'GET') {
      // Texto integral das obras, grafo, auditoria e backup: só administrador.
      const isPublicRead = action === 'status' || action === 'catalog' || action === 'falange';
      const auth = await authorizeRag(req, res, isPublicRead ? 'read' : 'admin');
      if (!auth.ok) return;

      if (action === 'status' || action === 'catalog') {
        const catalog = cloud ? await cloudCatalog() : loadCatalog();
        const graph = cloud ? await cloudGraph() : loadGraph();
        return res.status(200).json({
          localPreviewMode: auth.localPreviewMode,
          canManage: auth.localPreviewMode || (req as AuthenticatedRequest).user?.role === 'admin',
          storage: cloud ? 'firestore' : 'arquivo_local',
          searchPending: cloud ? await cloudPending() : false,
          areas: RELIGIOUS_AREAS,
          totalBooks: catalog.length,
          totalChunks: catalog.reduce((acc, b) => acc + b.chunkCount, 0),
          embeddedChunks: catalog.reduce((acc, b) => acc + (b.embeddedChunks || 0), 0),
          crossReferencesCount: graph.crossReferences.length,
          catalog,
        });
      }

      // Página Falange: o que o livro diz de cada entidade.
      if (action === 'falange') {
        const falange = await getFalange();
        return falange
          ? res.status(200).json(falange)
          : res.status(404).json({ error: 'A Parte III do livro não está no Cérebro agora.', code: 'BOOK_NOT_FOUND' });
      }

      if (action === 'book') {
        const bookId = String(req.query?.bookId || '');
        if (!/^[a-zA-Z0-9_-]{3,80}$/.test(bookId)) {
          return res.status(400).json({ error: 'bookId inválido.' });
        }
        const book = loadCatalogEntry(cloud, bookId);
        const found = cloud ? await cloudBook(bookId, 80) : book && { book, chunks: loadBookChunks(bookId) };
        if (!found) return res.status(404).json({ error: 'Obra não encontrada.' });
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, ...found });
      }

      if (action === 'graph') {
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, graph: cloud ? await cloudGraph() : loadGraph() });
      }

      if (action === 'audit') {
        const audit = cloud ? await cloudAudit() : auditBrain();
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, audit });
      }

      if (action === 'export') {
        if (cloud) {
          const one = await cloudExportBook(String(req.query?.bookId || ''));
          return one ? res.status(200).json(one) : res.status(404).json({ error: 'Obra não encontrada.' });
        }
        const bundle = exportMemory();
        res.setHeader('Content-Disposition', `attachment; filename="cerebro_religioso_${new Date().toISOString().slice(0, 10)}.json"`);
        return res.status(200).json(bundle);
      }

      return res.status(400).json({ error: 'Ação GET inválida.' });
    }

    if (req.method === 'POST') {
      if (action === 'query') {
        // Devolve trechos do livro: só o administrador. O livro é vendido.
        const auth = await authorizeRag(req, res, 'admin');
        if (!auth.ok) return;

        const parsed = QuerySchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Parâmetros de consulta inválidos.', details: parsed.error.format() });
        }
        const result = cloud ? await cloudQuery(parsed.data) : await deepQuery(parsed.data);
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, ...result });
      }

      const auth = await authorizeRag(req, res, 'admin');
      if (!auth.ok) return;

      if (action === 'describe') {
        const parsed = DescribeSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Dados do PDF inválidos.', details: parsed.error.format() });
        }
        return res.status(200).json({ description: await describeBook(parsed.data) });
      }

      if (action === 'ingest') {
        const parsed = IngestBatchSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Dados do lote inválidos.', details: parsed.error.format() });
        }
        const result = await (cloud ? cloudIngest : ingestBatch)(parsed.data.items, parsed.data.batchId);
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, ...result });
      }

      if (action === 'import') {
        const bundle = req.body?.bundle;
        if (!bundle) {
          return res.status(400).json({ error: 'Envie o objeto bundle para importação.' });
        }
        const result = cloud ? await cloudImport(bundle) : importMemory(bundle);
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, ...result });
      }

      if (action === 'delete') {
        const parsed = DeleteSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'bookId inválido.' });
        }
        const deleted = cloud ? await cloudDelete(parsed.data.bookId) : deleteBook(parsed.data.bookId);
        if (!deleted) return res.status(404).json({ error: 'Obra não encontrada.' });
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, deleted: true });
      }

      // Um passo do preparo da busca; a tela chama de novo até `done`.
      if (action === 'prepare') {
        const status = cloud
          ? await cloudPrepare()
          : { done: true, stage: 'pronto', message: 'No modo local a busca já está pronta.', totalChunks: 0, embeddedChunks: 0 };
        return res.status(200).json(status);
      }

      return res.status(400).json({ error: 'Ação POST inválida.' });
    }

    return res.status(405).json({ error: 'Método não permitido.' });
  } catch (err: any) {
    logger.error('RAG API error', err);
    if (isQuotaError(err)) return res.status(503).json({ error: QUOTA_MESSAGE, code: 'DAILY_QUOTA' });
    // Detalhe técnico só para o administrador.
    const detail = (req as AuthenticatedRequest).user?.role === 'admin' ? err?.message : undefined;
    return res.status(500).json({ error: detail || 'Não foi possível abrir agora. Tente de novo em um minuto.' });
  }
}
