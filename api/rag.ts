import type { Request, Response } from 'express';
import { z } from 'zod';
import { RELIGIOUS_AREAS } from '../src/types/rag.js';
import {
  auditBrain,
  deepQuery,
  deleteBook,
  embedPendingChunks,
  exportMemory,
  importMemory,
  ingestBatch,
  loadBookChunks,
  loadCatalog,
  loadGraph,
} from '../serverlib/services/ragService.js';
import { ragBackend, ragFlush, ragReady } from '../serverlib/services/ragStore.js';
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../serverlib/middleware/auth.js';
import { DescribeSchema, describeBook } from '../serverlib/services/ragDescribeService.js';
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
    // Só depois de autorizado carrega o cérebro do armazenamento permanente (Firestore).
    if (ok) await ragReady();
    return { ok, localPreviewMode: false };
  }

  if (isTest) {
    return { ok: true, localPreviewMode: true };
  }

  return { ok: true, localPreviewMode: true };
}

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  const action = String(req.query?.action || req.body?.action || 'status');

  try {
    if (req.method === 'GET') {
      // Texto integral das obras, grafo, auditoria e backup: só administrador.
      const isPublicRead = action === 'status' || action === 'catalog';
      const auth = await authorizeRag(req, res, isPublicRead ? 'read' : 'admin');
      if (!auth.ok) return;

      if (action === 'status' || action === 'catalog') {
        const catalog = loadCatalog();
        const graph = loadGraph();
        return res.status(200).json({
          localPreviewMode: auth.localPreviewMode,
          storage: ragBackend(),
          areas: RELIGIOUS_AREAS,
          totalBooks: catalog.length,
          totalChunks: catalog.reduce((acc, b) => acc + b.chunkCount, 0),
          embeddedChunks: catalog.reduce((acc, b) => acc + (b.embeddedChunks || 0), 0),
          crossReferencesCount: graph.crossReferences.length,
          catalog,
        });
      }

      if (action === 'book') {
        const bookId = String(req.query?.bookId || '');
        if (!/^[a-zA-Z0-9_-]{3,80}$/.test(bookId)) {
          return res.status(400).json({ error: 'bookId inválido.' });
        }
        const catalog = loadCatalog();
        const book = catalog.find((b) => b.bookId === bookId);
        if (!book) return res.status(404).json({ error: 'Obra não encontrada.' });
        const chunks = loadBookChunks(bookId);
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, book, chunks });
      }

      if (action === 'graph') {
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, graph: loadGraph() });
      }

      if (action === 'audit') {
        const audit = auditBrain();
        await ragFlush();
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, audit });
      }

      if (action === 'export') {
        const bundle = exportMemory();
        res.setHeader('Content-Disposition', `attachment; filename="cerebro_religioso_${new Date().toISOString().slice(0, 10)}.json"`);
        return res.status(200).json(bundle);
      }

      return res.status(400).json({ error: 'Ação GET inválida.' });
    }

    if (req.method === 'POST') {
      if (action === 'query') {
        const auth = await authorizeRag(req, res, 'read');
        if (!auth.ok) return;

        const parsed = QuerySchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Parâmetros de consulta inválidos.', details: parsed.error.format() });
        }
        const result = await deepQuery(parsed.data);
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
        const result = await ingestBatch(parsed.data.items, parsed.data.batchId);
        await ragFlush();
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, ...result });
      }

      if (action === 'import') {
        const bundle = req.body?.bundle;
        if (!bundle) {
          return res.status(400).json({ error: 'Envie o objeto bundle para importação.' });
        }
        const result = importMemory(bundle);
        await ragFlush();
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, ...result });
      }

      if (action === 'delete') {
        const parsed = DeleteSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'bookId inválido.' });
        }
        const deleted = deleteBook(parsed.data.bookId);
        if (!deleted) return res.status(404).json({ error: 'Obra não encontrada.' });
        await ragFlush();
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, deleted: true });
      }

      if (action === 'embed') {
        const max = Math.max(10, Math.min(400, Number(req.body?.maxChunks) || 200));
        const result = await embedPendingChunks(max);
        await ragFlush();
        return res.status(200).json({ localPreviewMode: auth.localPreviewMode, ...result });
      }

      return res.status(400).json({ error: 'Ação POST inválida.' });
    }

    return res.status(405).json({ error: 'Método não permitido.' });
  } catch (err: any) {
    logger.error('RAG API error', err);
    return res.status(500).json({ error: err?.message || 'Erro interno no Cérebro RAG.' });
  }
}
