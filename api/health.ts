import type { Request, Response } from 'express';
import { isFirebaseAdminActive } from '../serverlib/_firebaseAdmin.js';
import { getGeminiClient, runtimeModelChain, buildGenerationConfig } from '../serverlib/services/geminiService.js';

// Diagnóstico da IA do chat: /api/health?probe=ia
// Mostra só se a chave existe e se cada modelo respondeu — nunca a chave.
// Resultado guardado por 10 minutos para não gerar custo com acessos repetidos.
let iaCache: { at: number; body: unknown } | null = null;
const IA_CACHE_MS = 10 * 60 * 1000;

export function resumirErroIa(err: any): string {
  const status = err?.status || err?.statusCode;
  const msg = String(err?.message || err || '').replace(/AIza[0-9A-Za-z_\-]{10,}/g, '[chave]').slice(0, 180);
  if (status === 400 && /api key/i.test(msg)) return 'CHAVE_INVALIDA (400)';
  if (status === 401 || status === 403) return `SEM_PERMISSAO_OU_CHAVE_BLOQUEADA (${status})`;
  if (status === 404) return 'MODELO_NAO_EXISTE (404)';
  if (status === 429) return 'COTA_OU_FATURAMENTO_ESGOTADO (429)';
  return `${status || 'ERRO'}: ${msg}`;
}

async function diagnosticarIa() {
  if (iaCache && Date.now() - iaCache.at < IA_CACHE_MS) return iaCache.body;
  const ai = getGeminiClient();
  const body: any = { chaveConfigurada: Boolean(ai), modelos: [] as unknown[], verificadoEm: new Date().toISOString() };
  if (ai) {
    for (const modelo of runtimeModelChain()) {
      const inicio = Date.now();
      try {
        const r: any = await Promise.race([
          ai.models.generateContent({
            model: modelo,
            contents: 'Responda somente com a palavra: ok',
            config: buildGenerationConfig('Responda em português.', 0, 50, true) as any,
          }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT 20s')), 20000)),
        ]);
        const texto = String(r?.text || '').trim();
        body.modelos.push({
          modelo,
          ok: Boolean(texto),
          ms: Date.now() - inicio,
          ...(texto ? {} : { erro: `RESPOSTA_VAZIA finishReason=${r?.candidates?.[0]?.finishReason || '?'}` }),
        });
      } catch (err) {
        body.modelos.push({ modelo, ok: false, ms: Date.now() - inicio, erro: resumirErroIa(err) });
      }
    }
  }
  body.chatFunciona = body.modelos.some((m: any) => m.ok);
  iaCache = { at: Date.now(), body };
  return body;
}

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');

  if (req.query?.probe === 'ia') {
    try {
      return res.status(200).json(await diagnosticarIa());
    } catch (err) {
      return res.status(200).json({ chatFunciona: false, erro: resumirErroIa(err) });
    }
  }

  const isTestEnv = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);
  const readiness = isFirebaseAdminActive || isTestEnv;
  const isReadinessProbe = req.query?.probe === 'readiness';

  if (isReadinessProbe && !readiness) {
    return res.status(503).json({
      status: 'unready',
      liveness: true,
      readiness: false,
      service: 'Reino de Maria Padilha',
      timestamp: new Date().toISOString(),
    });
  }

  return res.status(200).json({
    status: readiness ? 'online' : 'degraded',
    liveness: true,
    readiness,
    service: 'Reino de Maria Padilha',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  });
}
