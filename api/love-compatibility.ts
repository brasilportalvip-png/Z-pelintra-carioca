import type { Request, Response } from 'express';
import crypto from 'crypto';
import { requireAuth, type AuthenticatedRequest } from '../serverlib/middleware/auth.js';
import { debitCredits, getUserCredits, refundCredits } from '../serverlib/services/creditService.js';
import { executeGeminiWithFallback } from '../serverlib/services/geminiService.js';
import { moldeDaFala, montarFala, type PedidoDaFala } from '../serverlib/fala.js';
import { pecasDaMesa } from '../serverlib/pecas.js';
import { getTemporalContext } from '../src/oraculos/temporalEngine.js';
import { classifyIntent } from '../src/oraculos/intentClassifier.js';
import { calculateLoveSynastry, type LoveSynastryReport } from '../src/oraculos/loveSynastryEngine.js';
import { saveOracleReading, getOracleReadingById, getReadingIdByIdempotency } from '../src/oraculos/readingStorage.js';
import { checkRateLimit } from '../serverlib/services/rateLimiter.js';
import { logger } from '../serverlib/services/logger.js';
import { parseAndValidateDate } from '../src/utils/dateNormalizer.js';
import {
  LOVE_COMPATIBILITY_COST,
  INSUFFICIENT_CREDITS_MESSAGE,
} from '../src/config/pricing.js';
import {
  recordSpiritualEvent,
} from '../serverlib/services/spiritualProfileService.js';
import {
  acquireOperation,
  completeOperation,
  failOperation,
} from '../serverlib/services/operationService.js';
import type { OracleReadingRecord, NatalData } from '../src/types/spiritual.js';
import { requireBookContext, oracleBookQuestions, writingTime } from '../serverlib/services/bookContextService.js';
import { personalidadeZePelintraSuprema } from '../src/oraculos/zePelintraPersona.js';
import { z } from 'zod';

const LoveCompatibilityRequestSchema = z.object({
  fullName2: z.string().min(2, 'Nome da segunda pessoa é obrigatório').max(150),
  birthDate2: z.string().min(8, 'Data de nascimento da segunda pessoa é obrigatória'),
  birthTime2: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Horário inválido (use HH:mm)').optional().or(z.literal('')).nullable(),
  idempotencyKey: z.string().min(1, 'idempotencyKey é obrigatória para a comparação amorosa').max(100),
});

export default async function handler(req: Request, res: Response) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const authReq = req as AuthenticatedRequest;
  const isAuthed = await requireAuth(authReq, res);
  if (!isAuthed) return;

  const user = authReq.user!;
  const correlationId = authReq.correlationId;

  // Rate Limiting
  const rateLimit = await checkRateLimit(`love_${user.uid}`, 15, 60000);
  if (!rateLimit.allowed) {
    return res.status(429).json({
      error: 'Muitas tentativas de consulta em curto período. Por favor, aguarde um minuto.',
      code: 'RATE_LIMIT_EXCEEDED',
    });
  }

  // Validate request
  const parseResult = LoveCompatibilityRequestSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'Dados da segunda pessoa inválidos ou incompletos.',
      details: parseResult.error.format(),
    });
  }

  const { fullName2, birthDate2, birthTime2, idempotencyKey } = parseResult.data;

  // Validate dates strictly
  try {
    parseAndValidateDate(user.birthDate);
    parseAndValidateDate(birthDate2);
  } catch (dateErr: any) {
    return res.status(400).json({ error: dateErr.message });
  }

  // 1. Atomic Operation Idempotency Lock: strictly acquired BEFORE debit, draw, or Gemini
  const opCheck = await acquireOperation(user.uid, idempotencyKey, 'love_compatibility');

if (opCheck.status === 'completed') {
  return res.status(200).json({
    ...opCheck.operation.resultPayload,
    isCached: true,
  });
}

if (opCheck.status === 'failed') {
  return res.status(409).json({
    error: 'A tentativa anterior não terminou e não ficou cobrada. Pode tentar de novo.',
    code: 'OPERATION_PREVIOUSLY_FAILED',
    newCreditsBalance: await getUserCredits(user.uid).catch(() => user.credits),
  });
}

if (opCheck.status === 'processing') {
  return res.status(409).json({
    error: 'Esta sinastria amorosa já está sendo processada. Por favor, aguarde.',
    code: 'OPERATION_IN_PROGRESS',
  });
}

  // 2. Pre-check user credit balance
  if (user.credits < LOVE_COMPATIBILITY_COST) {
    await failOperation(user.uid, idempotencyKey, 'INSUFFICIENT_CREDITS');
    return res.status(402).json({
      error: INSUFFICIENT_CREDITS_MESSAGE,
      code: 'INSUFFICIENT_CREDITS',
      requiredCredits: LOVE_COMPATIBILITY_COST,
      currentCredits: user.credits,
    });
  }

  // 3. Transactional Debit of exactly 5 credits
  let debitResult: { success: boolean; newBalance: number; ledgerId: string };
  try {
    debitResult = await debitCredits({
      uid: user.uid,
      amount: LOVE_COMPATIBILITY_COST,
      type: 'reading',
      description: `Sinastria e Compatibilidade Amorosa com ${fullName2}`,
      idempotencyKey,
    });
  } catch (debitErr: any) {
    await failOperation(user.uid, idempotencyKey, debitErr.message || 'DEBIT_FAILED');
    return res.status(402).json({
      error: debitErr.message === 'INSUFFICIENT_CREDITS' ? INSUFFICIENT_CREDITS_MESSAGE : 'Falha ao debitar créditos para a sinastria. Nada foi cobrado.',
      code: debitErr.message === 'INSUFFICIENT_CREDITS' ? 'INSUFFICIENT_CREDITS' : 'DEBIT_FAILED',
    });
  }

  const readingId = `read_love_${crypto.randomUUID()}`;
  const userTimezone = user.timezone || 'America/Sao_Paulo';
  const temporal = getTemporalContext(userTimezone);

  // 4. Authoritative Server Calculation of Love Synastry & SINGLE Tarot Draw
  let synastryReport: LoveSynastryReport;
  try {
    synastryReport = calculateLoveSynastry({
      name1: user.fullName,
      birthDate1: user.birthDate,
      birthTime1: user.birthTime || null,
      name2: fullName2,
      birthDate2,
      birthTime2: birthTime2 || null,
    });
  } catch (calcErr: any) {
  // If calculation fails, mark operation as failed before refund
  await failOperation(
    user.uid,
    idempotencyKey,
    'LOVE_CALCULATION_FAILED',
    debitResult.ledgerId
  );

  // If calculation fails, refund credits immediately
  await refundCredits({
      uid: user.uid,
      amount: LOVE_COMPATIBILITY_COST,
      reason: 'Erro de cálculo natal na sinastria amorosa',
      referenceId: debitResult.ledgerId,
    }).catch(() => {});

    return res.status(400).json({ error: calcErr.message || 'Erro ao processar mapas de compatibilidade.' });
  }

  // Livros do Cérebro: signo, número, sefirá e anjo dos dois, as três cartas e o tema da relação.
  const signs = [...new Set([synastryReport.person1.astrology.sunSign, synastryReport.person2.astrology.sunSign])];
  let bookFailed = false;
  const bookStart = Date.now();
  const bookContext = await requireBookContext(
    [
      ...signs.flatMap((sunSign) => oracleBookQuestions({ astrology: { sunSign } }, '')),
      ...oracleBookQuestions({ tarotSpread: synastryReport.tarotSpread }, 'amor entre o casal, união, respeito e confiança no relacionamento'),
      ...[synastryReport.person1, synastryReport.person2].flatMap((p) => oracleBookQuestions({ numerology: p.numerology, cabala: p.cabala }, '')),
    ].filter((q, i, all) => all.findIndex((o) => o.query === q.query) === i),
    correlationId
  ).catch(() => { bookFailed = true; return ''; });

  // As cartas, os signos e os números dos dois: o que o livro diz deles quem escreve é o site.
  const dosDois = [synastryReport.person1, synastryReport.person2];
  const daFala: PedidoDaFala = {
    modo: 'jogo', pergunta: `amor entre ${user.fullName} e ${fullName2}`,
    pecas: [
      ...pecasDaMesa({ tarotSpread: synastryReport.tarotSpread }),
      ...signs.map((s) => ({ titulo: `Sol em ${s}`, nomes: [s] })),
      ...[...new Set(dosDois.map((p) => p.numerology.lifePathNumber))].map((n) => ({ titulo: `Caminho de vida: ${n}`, nomes: ['Caminho de Vida'] })),
    ],
  };
  // 5. Structure AI Prompt respecting official reading order
  const systemInstruction = `
${personalidadeZePelintraSuprema('Zé Pelintra Carioca')}

ORDEM DE LEITURA DA SINASTRIA:
1. Consulente (Pessoa 1): essência natal, signo ${synastryReport.person1.astrology.sunSign}, elemento ${synastryReport.person1.astrology.element}, caminho de vida ${synastryReport.person1.numerology.lifePathNumber}.
2. Pessoa Consultada (Pessoa 2): essência natal, signo ${synastryReport.person2.astrology.sunSign}, elemento ${synastryReport.person2.astrology.element}, caminho de vida ${synastryReport.person2.numerology.lifePathNumber}.
3. Encontro dos Elementos e Vibrações: ${synastryReport.elementalDynamic.description}.
4. Ressonância Cabalística: ${synastryReport.cabalisticAlignment.pillarDynamic} (${synastryReport.cabalisticAlignment.spiritualBondLevel}).
5. Revelação do Tarot da Relação (interprete exatamente as 3 cartas reais sorteadas):
${synastryReport.tarotSpread.map((pos, idx) => `   - Posição ${idx + 1} (${pos.label}): ${pos.card.name} ${pos.isReversed ? '[INVERTIDA]' : '[DIRETA]'} — ${pos.card.uprightMeaning}`).join('\n')}
6. Pontos Fortes, Riscos de Ilusão, Cuidados e Orientação Prática de Zé Pelintra Carioca.

DIRETRIZES:
- Não dê garantias cegas nem prometa retorno garantido. Respeite sempre o livre-arbítrio.
- Não invente outras cartas de Tarot; fale estritamente sobre as cartas sorteadas acima.
- Desenvolva a interpretação com profundidade, entre 700 e 2.800 caracteres, em português natural.
${bookContext}${moldeDaFala(bookContext, daFala)}
`.trim();

  const userPrompt = `Realize a leitura completa da sinastria sagrada entre ${user.fullName} e ${fullName2}.`;

  const natalData: NatalData = {
    fullName: user.fullName,
    birthDate: user.birthDate,
    birthTime: user.birthTime || null,
    timezone: userTimezone,
  };

  const intent = classifyIntent(`Compatibilidade amorosa com ${fullName2}`, userTimezone);

  // 6. Call Gemini with Fallback
  let geminiResult;
  try {
    if (bookFailed) throw new Error('BOOK_UNAVAILABLE');
    geminiResult = await executeGeminiWithFallback({
      systemInstruction,
      userPrompt,
      natalData,
      temporal,
      intent,
      rawOracleResult: {
        tarotSpread: synastryReport.tarotSpread,
        customDetails: {
          synastryReport,
        },
      },
      temperature: 0.6,
      maxTokens: 2000,
      globalTimeoutMs: writingTime(bookStart),
      correlationId,
    });
  } catch (gemErr) {
    logger.error('Gemini call failed during love compatibility', gemErr, correlationId);
    geminiResult = { text: '', modelUsed: 'failed', attempts: 1, fallbackLevel: 3, latencyMs: 0, isFallback: true };
  }

  // 7. If Gemini failed completely, issue automatic single refund
  if (!geminiResult.text || geminiResult.modelUsed === 'all_models_failed' || geminiResult.modelUsed === 'offline-local-simulator') {
    logger.warn('AI interpretation failed for love compatibility, executing single refund of 5 credits', { uid: user.uid, readingId, ledgerId: debitResult.ledgerId });
    await failOperation(user.uid, idempotencyKey, 'AI_INTERPRETATION_FAILED', debitResult.ledgerId);
    const refundRes = await refundCredits({
      uid: user.uid,
      amount: LOVE_COMPATIBILITY_COST,
      reason: 'Oscilação técnica temporária na interpretação da sinastria — estorno automático integral',
      referenceId: debitResult.ledgerId,
    }).catch(() => null);

    return res.status(502).json({
      error: 'A conexão caiu no meio da consulta. Seus 5 créditos já voltaram para a conta. Tente de novo.',
      creditsRefunded: LOVE_COMPATIBILITY_COST,
      newCreditsBalance: refundRes?.newBalance ?? user.credits,
    });
  }

  geminiResult.text = montarFala(geminiResult.text, bookContext, daFala);

  // 8. Persist Oracle Reading Record
  const readingRecord: OracleReadingRecord = {
    id: readingId,
    readingId,
    uid: user.uid,
    oracleType: 'tarot',
    spreadType: 'love_synastry',
    question: `Sinastria e Compatibilidade Amorosa: ${user.fullName} & ${fullName2}`,
    intent,
    natalSnapshot: natalData,
    rawResult: {
      tarotSpread: synastryReport.tarotSpread,
      customDetails: {
        synastryReport,
      },
    },
    interpretationHtml: geminiResult.text,
    practicalAdvice: 'Cultivem a transparência mútua e honrem o tempo de amadurecimento dos sentimentos.',
    modelUsed: geminiResult.modelUsed,
    fallbackLevel: geminiResult.fallbackLevel,
    creditCost: LOVE_COMPATIBILITY_COST,
    createdAt: new Date().toISOString(),
    timezone: userTimezone,
  };

  try {
    await saveOracleReading(readingRecord, idempotencyKey);
  } catch (saveErr) {
    logger.error('Failed to save oracle reading for love compatibility, executing refund', saveErr, correlationId);
    await failOperation(user.uid, idempotencyKey, 'SAVE_READING_FAILED', debitResult.ledgerId);
    const refundRes = await refundCredits({
      uid: user.uid,
      amount: LOVE_COMPATIBILITY_COST,
      reason: 'Falha técnica ao persistir leitura da sinastria — estorno automático integral',
      referenceId: debitResult.ledgerId,
    }).catch(() => null);

    return res.status(500).json({
      error: 'Não foi possível concluir o registro da sinastria amorosa. Seus créditos foram estornados integralmente.',
      creditsRefunded: LOVE_COMPATIBILITY_COST,
      newCreditsBalance: refundRes?.newBalance ?? user.credits,
    });
  }

  // 9. Record spiritual event with explicit romantic classification (Section 20 & 57)
  await recordSpiritualEvent({
    uid: user.uid,
    category: 'amor',
    readingId,
    summary: `Sinastria amorosa: ${user.fullName} & ${fullName2}`,
    partnerName: fullName2,
    relationType: 'amor',
  }).catch(() => {});

  const responsePayload = {
    reading: geminiResult.text,
    synastryReport,
    readingRecord,
    newCreditsBalance: debitResult.newBalance,
    creditsCost: LOVE_COMPATIBILITY_COST,
  };

  await completeOperation(user.uid, idempotencyKey, {
    readingId,
    ledgerId: debitResult.ledgerId,
    rawOracleResult: {
      tarotSpread: synastryReport.tarotSpread,
      customDetails: { synastryReport },
    },
    resultPayload: responsePayload,
  });

  return res.status(200).json(responsePayload);
}
