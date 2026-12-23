import type { Request, Response } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../serverlib/middleware/auth.js';
import { OracleReadingRequestSchema } from '../serverlib/validation/schemas.js';
import { debitCredits, refundCredits } from '../serverlib/services/creditService.js';
import { executeGeminiWithFallback } from '../serverlib/services/geminiService.js';
import { getTemporalContext } from '../src/oraculos/temporalEngine.js';
import { classifyIntent } from '../src/oraculos/intentClassifier.js';
import { drawTarotCards } from '../src/oraculos/tarotEngine.js';
import { throwBuzios } from '../src/oraculos/buziosEngine.js';
import { calculateNumerology } from '../src/oraculos/numerologyEngine.js';
import { calculateCabala } from '../src/oraculos/cabalaEngine.js';
import { calculateAstrology } from '../src/oraculos/astrologyEngine.js';
import { drawBaralhoCigano } from '../src/oraculos/baralhoCiganoEngine.js';
import { drawBaralhoTradicional } from '../src/oraculos/baralhoTradicionalEngine.js';
import { tossThreeCoins } from '../src/oraculos/moedasEngine.js';
import { rollThreeDice } from '../src/oraculos/dadosEngine.js';
import { getBookContext, oracleBookQuestions } from '../serverlib/services/bookContextService.js';
import { CRISIS_REPLY, isCrisisMessage } from '../serverlib/services/careService.js';
import { throwOpele } from '../src/oraculos/ifaEngine.js';
import { readSky } from '../src/oraculos/skyEngine.js';
import { drawHebrewLetters } from '../src/oraculos/hebrewLettersEngine.js';
import { drawAngel, guardianAngel } from '../src/oraculos/angelsEngine.js';
import { drawDaimon } from '../src/oraculos/daimonsEngine.js';
import { personalidadeZePelintraSuprema } from '../src/oraculos/zePelintraPersona.js';
import {
  saveOracleReading,
  getOracleReadingById,
  getReadingIdByIdempotency,
} from '../src/oraculos/readingStorage.js';
import {
  acquireOperation,
  completeOperation,
  failOperation,
} from '../serverlib/services/operationService.js';
import { checkRateLimit } from '../serverlib/services/rateLimiter.js';
import { logger } from '../serverlib/services/logger.js';
import type { OracleReadingRecord, OracleRawResult, NatalData, ParticipantRole } from '../src/types/spiritual.js';
import {
  READING_CONSULTATION_COST,
  INSUFFICIENT_CREDITS_MESSAGE,
} from '../src/config/pricing.js';
import {
  assembleSpiritualAIContext,
  recordSpiritualEvent,
} from '../serverlib/services/spiritualProfileService.js';

export default async function handler(req: Request, res: Response) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const authReq = req as AuthenticatedRequest;
  const isAuthed = await requireAuth(authReq, res);
  if (!isAuthed) return;

  const user = authReq.user!;
  const correlationId = authReq.correlationId;

  // Rate Limiting: max 15 readings per minute per user
  const rateLimit = await checkRateLimit(`read_${user.uid}`, 15, 60000);
  if (!rateLimit.allowed) {
    return res.status(429).json({
      error: 'Muitas consultas solicitadas em curto período. Por favor, aguarde um minuto.',
      code: 'RATE_LIMIT_EXCEEDED',
    });
  }

  // Validate request
  const parseResult = OracleReadingRequestSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'Parâmetros da consulta inválidos.',
      code: 'INVALID_REQUEST',
      details: parseResult.error.format(),
    });
  }

  const {
    type,
    question,
    specificName,
    specificDate,
    relationshipContext,
    participantRelation,
    participantRole,
    idempotencyKey,
    readingId,
  } = parseResult.data;

  // 1. Check if readingId was provided (historical reading retrieval - free, no draw, no debit)
  if (readingId) {
    const existing = await getOracleReadingById(user.uid, readingId);
    if (existing) {
      return res.status(200).json({
        reading: existing.interpretationHtml,
        readingRecord: existing,
        type: existing.oracleType,
        aiUsed: existing.modelUsed !== 'offline-local-simulator',
        isCached: true,
      });
    } else {
      return res.status(404).json({
        error: 'Consulta não encontrada ou acesso não autorizado.',
        code: 'NOT_FOUND',
      });
    }
  }

  // Sofrimento grave não vira consulta, nem cobrança.
  if (isCrisisMessage(question)) {
    return res.status(422).json({ error: CRISIS_REPLY, code: 'CARE_FIRST' });
  }

  // IdempotencyKey is strictly mandatory for any new paid reading consultation
  if (!idempotencyKey || typeof idempotencyKey !== 'string' || idempotencyKey.trim().length === 0) {
    return res.status(400).json({
      error: 'idempotencyKey é obrigatória para realizar uma consulta oracular.',
      code: 'MISSING_IDEMPOTENCY_KEY',
    });
  }

  // Atomic Operation Lock acquired BEFORE debit, draw, or Gemini
  const opCheck = await acquireOperation(user.uid, idempotencyKey, 'reading');

if (opCheck.status === 'completed') {
  return res.status(200).json({
    ...opCheck.operation.resultPayload,
    isCached: true,
  });
}

if (opCheck.status === 'failed') {
  return res.status(409).json({
    error: 'Esta tentativa anterior falhou e foi encerrada. Inicie uma nova consulta.',
    code: 'OPERATION_PREVIOUSLY_FAILED',
  });
}

if (opCheck.status === 'processing') {
  return res.status(409).json({
    error: 'Esta consulta oracular já está sendo processada. Por favor, aguarde.',
    code: 'OPERATION_IN_PROGRESS',
  });
}

  // REGRA DO PROPRIETÁRIO: Cada consulta oracular paga custa exatamente 5 créditos
  const creditCost = READING_CONSULTATION_COST; // 5 créditos

  // Pre-check balance before execution
  if (user.credits < creditCost) {
    await failOperation(user.uid, idempotencyKey, 'INSUFFICIENT_CREDITS');
    return res.status(402).json({
      error: INSUFFICIENT_CREDITS_MESSAGE,
      code: 'INSUFFICIENT_CREDITS',
    });
  }

  // 2. Debit Credits transactionally
  let debitResult: { success: boolean; newBalance: number; ledgerId: string };
  try {
    debitResult = await debitCredits({
      uid: user.uid,
      amount: creditCost,
      type: 'reading',
      description: `Consulta oracular: ${type}`,
      idempotencyKey,
    });
  } catch (err: any) {
    await failOperation(user.uid, idempotencyKey, err.message || 'DEBIT_FAILED');
    if (err.message === 'INSUFFICIENT_CREDITS') {
      return res.status(402).json({
        error: INSUFFICIENT_CREDITS_MESSAGE,
        code: 'INSUFFICIENT_CREDITS',
      });
    }
    logger.error('Credit debit failure in reading', err, correlationId);
    return res.status(500).json({ error: 'Falha ao debitar créditos da leitura.' });
  }
try {

  // 3. Prepare Context & Real Oracle Execution
  const userTimezone = user.timezone || 'America/Sao_Paulo';
  const temporal = getTemporalContext(userTimezone);
  const userQuestion = question?.trim() || `Consulta geral aos oráculos sagrados na modalidade ${type}`;
  const intent = classifyIntent(userQuestion, userTimezone);

  // Authoritative consulente natal data from database ONLY (client cannot override)
  const natalSnapshot: NatalData = {
    fullName: user.fullName || 'Consulente',
    birthDate: user.birthDate || '',
    birthTime: user.birthTime || null,
    timezone: userTimezone,
  };

  // Explicit mapping of relationship context — NEVER assume "parceiro_amoroso" if declared business/family/work
  let assignedRole: ParticipantRole = 'outro';
  let assignedContext = 'consulta';

  if (specificName) {
    const rawRel = (relationshipContext || participantRelation || participantRole || '').toLowerCase().trim();
    if (rawRel === 'sociedade' || rawRel === 'socio') {
      assignedRole = 'socio';
      assignedContext = 'sociedade';
    } else if (['trabalho', 'chefe', 'funcionario', 'cliente'].includes(rawRel)) {
      assignedRole = rawRel === 'chefe' ? 'chefe' : rawRel === 'funcionario' ? 'funcionario' : 'outro';
      assignedContext = 'trabalho';
    } else if (rawRel === 'familia' || rawRel === 'familiar') {
      assignedRole = 'familiar';
      assignedContext = 'familia';
    } else if (rawRel === 'amizade' || rawRel === 'amigo') {
      assignedRole = 'amigo';
      assignedContext = 'amizade';
    } else if (['amor', 'ex', 'conjuge', 'namorado', 'namorada', 'parceiro_amoroso'].includes(rawRel)) {
      assignedRole = rawRel === 'ex' ? 'ex' : 'parceiro_amoroso';
      assignedContext = 'amor';
    } else if (intent.isRomantic) {
      assignedRole = 'parceiro_amoroso';
      assignedContext = 'amor';
    }

    const existingParticipant = intent.participants.find((p) => p.name.toLowerCase() === specificName.toLowerCase());
    if (existingParticipant) {
      if (specificDate && !existingParticipant.birthDate) existingParticipant.birthDate = specificDate;
      existingParticipant.role = assignedRole;
      existingParticipant.relationshipContext = assignedContext;
    } else {
      intent.participants.push({
        name: specificName,
        birthDate: specificDate,
        role: assignedRole,
        relationshipContext: assignedContext,
      });
    }
  }

  const rawResult: OracleRawResult = {};

  // Execute REAL physical/digital oracle calculations
  if (type === 'tarot' || type === 'premium_complete') {
    rawResult.tarotSpread = drawTarotCards(3);
  }

  if (type === 'baralho_cigano' || type === 'premium_complete') {
    rawResult.baralhoCigano = drawBaralhoCigano(3);
  }

  if (type === 'baralho_tradicional' || type === 'premium_complete') {
    rawResult.baralhoTradicional = drawBaralhoTradicional(3);
  }

  if (type === 'moedas' || type === 'premium_complete') {
    rawResult.moedas = tossThreeCoins();
  }

  if (type === 'dados' || type === 'premium_complete') {
    rawResult.dados = rollThreeDice();
  }

  if (type === 'buzios' || type === 'premium_complete') {
    rawResult.buzios = throwBuzios();
  }

  if (type === 'numerology' || type === 'premium_complete') {
    rawResult.numerology = calculateNumerology(natalSnapshot.fullName, natalSnapshot.birthDate);
  }

  if (type === 'cabala' || type === 'premium_complete') {
    rawResult.cabala = calculateCabala(natalSnapshot.birthDate, natalSnapshot.birthTime);
  }

  if (type === 'astrology' || type === 'premium_complete') {
    rawResult.astrology = calculateAstrology(natalSnapshot.birthDate, natalSnapshot.birthTime, userTimezone);
  }

  if (type === 'odu') {
    const buz = throwBuzios();
    rawResult.buzios = buz;
    rawResult.oduCalculated = {
      name: buz.oduName,
      number: buz.openCount,
      description: buz.oduEnergy,
    };
  }

  if (type === 'buzios_completo') {
    rawResult.buzios = throwBuzios();
    rawResult.buziosSegundaCaida = throwBuzios();
  }
  if (type === 'ifa_256') rawResult.ifa = throwOpele();
  if (type === 'lua_ceu') rawResult.ceu = readSky(new Date(), userTimezone);
  if (type === 'cabala_letras') rawResult.letras = drawHebrewLetters();
  if (type === 'anjos_72') {
    rawResult.anjos = { guardiao: guardianAngel(natalSnapshot.birthDate, natalSnapshot.birthTime), mensageiro: drawAngel() };
  }
  if (type === 'daimons_72') rawResult.daimon = drawDaimon();

  const newReadingId = `read_${crypto.randomUUID()}`;

  // 4. Assemble deep permanent spiritual profile & AI context
  // If the extended profile fails, the real oracle result must still be delivered.
  let spiritualSystemContext = '';
  try {
    const spiritualAI = await assembleSpiritualAIContext({
      user,
      question: userQuestion,
      rawOracleResult: rawResult,
      partnerData: specificName ? {
        name: specificName,
        birthDate: specificDate,
        role: assignedRole,
        relationshipContext: assignedContext,
      } : undefined,
    });
    spiritualSystemContext = spiritualAI.systemContext;
  } catch (contextErr) {
    logger.warn('Spiritual profile/context unavailable; continuing with real oracle result', { error: String(contextErr) });
    spiritualSystemContext = 'Interprete com profundidade exclusivamente os resultados reais do oráculo fornecidos nesta consulta, respeitando o livre-arbítrio e sem inventar resultados.';
  }

  // Livros do Cérebro: o que saiu no jogo e a pergunta da pessoa.
  const bookContext = await getBookContext(oracleBookQuestions(rawResult, question?.trim() || ''), correlationId);

  // 5. Gemini Interpretation of the REAL Oracle Result
  const systemInstruction = `
${personalidadeZePelintraSuprema('Zé Pelintra Carioca')}

REGRAS DO MÉTODO (${type}):
Você recebeu os resultados VERDADEIROS calculados pelo servidor. Não invente cartas, moedas, dados ou búzios diferentes dos enviados.
Explique cada posição/resultado e sintetize uma reflexão clara e prática. Produza uma interpretação completa e bem estruturada (entre 1.200 e 3.200 caracteres), sem cortar no meio e sem fazer previsões fatais ou promessas absolutas.
${METHOD_NOTES[type] || ''}

${spiritualSystemContext}${bookContext}
`.trim();

  let interpretationHtml = '';
  let modelUsed = 'offline-local-simulator';
  let fallbackLevel = 0;

  try {
    const geminiRes = await executeGeminiWithFallback({
      systemInstruction,
      userPrompt: `Interprete este oráculo (${type}) para a pergunta: "${userQuestion}". Pessoa específica envolvida: ${specificName || 'nenhuma'}.`,
      natalData: natalSnapshot,
      temporal,
      intent,
      rawOracleResult: rawResult,
      temperature: 0.8,
      maxTokens: 2200,
      correlationId,
    });

    if (geminiRes.text) {
      interpretationHtml = geminiRes.text;
      modelUsed = geminiRes.modelUsed;
      fallbackLevel = geminiRes.fallbackLevel;
    }
  } catch (geminiErr) {
    logger.warn('Gemini failed for reading, using structured local interpretation:', { error: String(geminiErr) });
  }

  // If AI generation failed, generate deterministic structured local interpretation based EXCLUSIVELY on real rawResult
  if (!interpretationHtml) {
    interpretationHtml = buildStructuredLocalInterpretation(type, natalSnapshot, rawResult, intent);
    modelUsed = 'offline-local-simulator';
  }

  const readingRecord: OracleReadingRecord = {
    id: newReadingId,
    readingId: newReadingId,
    uid: user.uid,
    oracleType: type as any,
    spreadType: type === 'tarot' ? 'tres_cartas' : undefined,
    question: userQuestion,
    intent,
    natalSnapshot,
    rawResult,
    interpretationHtml,
    practicalAdvice: 'Mantenha a firmeza de pensamento, honre sua palavra e aja com dignidade nos seus passos.',
    modelUsed,
    fallbackLevel,
    creditCost,
    createdAt: new Date().toISOString(),
    timezone: userTimezone,
  };

  try {
    await saveOracleReading(readingRecord, idempotencyKey);
  } catch (saveErr) {
    logger.error('Failed to save oracle reading in /api/reading, executing refund', saveErr, correlationId);
    await failOperation(user.uid, idempotencyKey, 'SAVE_READING_FAILED', debitResult.ledgerId);
    await refundCredits({
      uid: user.uid,
      amount: creditCost,
      reason: 'Falha técnica ao persistir leitura oracular — estorno automático integral',
      referenceId: debitResult.ledgerId,
    }).catch(() => null);

    return res.status(500).json({
      error: 'Não foi possível salvar a leitura oracular. Seus créditos foram estornados integralmente.',
      code: 'SAVE_READING_FAILED',
    });
  }

  recordSpiritualEvent({
    uid: user.uid,
    category: type,
    readingId: newReadingId,
    summary: `${type}: ${userQuestion}`,
    partnerName: specificName,
    relationType: assignedRole,
  }).catch(() => {});

  const responsePayload = {
    reading: interpretationHtml,
    readingRecord,
    type,
    aiUsed: modelUsed !== 'offline-local-simulator',
    newCreditsBalance: debitResult.newBalance,
  };

  await completeOperation(user.uid, idempotencyKey, {
    readingId: newReadingId,
    ledgerId: debitResult.ledgerId,
    rawOracleResult: rawResult,
    resultPayload: responsePayload,
  });

  return res.status(200).json(responsePayload);

} catch (err: any) {
  logger.error(
    'Falha após débito durante execução da consulta, executando estorno',
    err,
    correlationId
  );

  await failOperation(
    user.uid,
    idempotencyKey,
    err?.message || 'READING_EXECUTION_FAILED',
    debitResult.ledgerId
  );

  const refundRes = await refundCredits({
    uid: user.uid,
    amount: creditCost,
    reason: 'Falha técnica durante a execução da consulta — estorno automático integral',
    referenceId: debitResult.ledgerId,
  }).catch(() => null);

  return res.status(500).json({
    error: 'Não foi possível concluir a consulta. Seus créditos foram estornados integralmente.',
    code: 'READING_EXECUTION_FAILED',
    refunded: true,
    newCreditsBalance: refundRes?.newBalance,
  });
}
}

/** Orientação própria dos métodos novos. */
const METHOD_NOTES: Record<string, string> = {
  ifa_256:
    'Odù sorteado no opelê: a perna direita é a força principal e a esquerda a completa. Conte o que esse odù ensina, uma história dele se os livros trouxerem, e um conselho prático. Não mande fazer sacrifício de animal. Diga que oferenda e iniciação se tratam com um babalaô de confiança.',
  buzios_completo:
    'Duas caídas: o primeiro odù (buzios) é o principal, quem fala pela pessoa; o segundo (buziosSegundaCaida) completa o recado. Leia os dois separados e depois juntos. Se for o mesmo, o recado está reforçado.',
  lua_ceu:
    'Posições reais do céu neste momento, por cálculo astronômico. Não invente outras. Fale da fase da Lua, da Lua no signo e do que o momento favorece, e cite as próximas fases com as datas fornecidas.',
  cabala_letras:
    'Três letras hebraicas sorteadas: Situação, Desafio e Direção. Use o sentido da palavra, o caminho entre as esferas e o arcano de cada uma.',
  anjos_72:
    'O guardião vem do nascimento e não muda; o mensageiro foi sorteado para esta pergunta. Fale dos dois com ternura e termine com uma prece curta escrita por você.',
  daimons_72:
    'Trate o daimon como uma força interior: o desejo, o medo ou o orgulho que a pessoa precisa conhecer para não ser mandada por ele. Mostre o lado difícil e a força que nasce dele, e termine com o anjo que o equilibra. Não assuste. Nunca ensine evocação, selo, pacto, oferenda ou pedido ao daimon, nem diga que a pessoa está possuída ou perseguida.',
};

function buildStructuredLocalInterpretation(
  type: string,
  natal: NatalData,
  raw: OracleRawResult,
  intent: any
): string {
  let body = '';

  if (raw.tarotSpread) {
    body += `<h4>🃏 Cartas do Tarot Reveladas:</h4>`;
    raw.tarotSpread.forEach((pos) => {
      body += `<p><strong>${pos.label}: ${pos.card.name}</strong> (${pos.isReversed ? 'Invertida' : 'Direta'})<br/>
      ${pos.specificInterpretation || pos.card.uprightMeaning}<br/>
      <em>Conselho: ${pos.card.spiritualAdvice}</em></p>`;
    });
  }

  if (raw.baralhoCigano) {
    body += `<h4>🃏 Baralho Cigano (36 Cartas):</h4><p>${raw.baralhoCigano.summary}</p>`;
    raw.baralhoCigano.cards.forEach((pos: any) => {
      body += `<p><strong>${pos.label}: ${pos.card.number} — ${pos.card.name}</strong> (${pos.card.keyword})<br/>
      ${pos.card.meaning}<br/>
      <em>Orientação: ${pos.card.advice}</em></p>`;
    });
  }

  if (raw.baralhoTradicional) {
    body += `<h4>♠️ Baralho Tradicional (52 Cartas):</h4><p>${raw.baralhoTradicional.summary}</p>`;
    raw.baralhoTradicional.cards.forEach((pos: any) => {
      body += `<p><strong>${pos.label}: ${pos.card.name}</strong> (${pos.card.domain})<br/>
      ${pos.card.meaning}<br/>
      <em>Orientação: ${pos.card.advice}</em></p>`;
    });
  }

  if (raw.moedas) {
    body += `<h4>🪙 Oráculo das 3 Moedas:</h4>
    <p>Lançamento: <strong>${raw.moedas.coins.join(' · ')}</strong><br/>
    <strong>${raw.moedas.patternName}</strong> — ${raw.moedas.energy}<br/>
    <em>Orientação:</em> ${raw.moedas.advice}</p>`;
  }

  if (raw.dados) {
    body += `<h4>🎲 Oráculo dos 3 Dados:</h4>
    <p>Dados: <strong>${raw.dados.dice.join(' - ')}</strong> (Soma: <strong>${raw.dados.total}</strong>) — ${raw.dados.pattern}<br/>
    ${raw.dados.energy}<br/>
    <em>Orientação:</em> ${raw.dados.advice}</p>`;
  }

  if (raw.buzios) {
    body += `<h4>🐚 Jogo de Búzios:</h4>
    <p>Caída com <strong>${raw.buzios.openCount} búzios abertos</strong> e <strong>${raw.buzios.closedCount} fechados</strong>.<br/>
    Odù Regente: <strong>${raw.buzios.oduName}</strong> — ${raw.buzios.oduEnergy}<br/>
    <em>Conselho do Odù:</em> ${raw.buzios.oduAdvice}</p>`;
  }

  if (raw.buziosSegundaCaida) {
    body += `<h4>🐚 Segunda Caída:</h4>
    <p><strong>${raw.buziosSegundaCaida.openCount} búzios abertos</strong> — Odù <strong>${raw.buziosSegundaCaida.oduName}</strong> — ${raw.buziosSegundaCaida.oduEnergy}<br/>
    <em>O que completa:</em> ${raw.buziosSegundaCaida.oduAdvice}</p>`;
  }

  if (raw.ifa) {
    body += `<h4>📿 Odù de Ifá: ${raw.ifa.name}</h4>
    <p>Lugar ${raw.ifa.position} entre os 256. Sinal: ${raw.ifa.signal.map((l) => l.join(' ')).join(' / ')}</p>
    <p>Força principal, ${raw.ifa.right}: ${raw.ifa.rightTheme}.</p>
    ${raw.ifa.isMeji ? '<p>Odù duplo: a mesma força nas duas pernas, com recado mais forte.</p>' : `<p>O que completa, ${raw.ifa.left}: ${raw.ifa.leftTheme}.</p>`}`;
  }

  if (raw.ceu) {
    body += `<h4>🌕 Lua e Céu de Agora:</h4>
    <p><strong>${raw.ceu.phase}</strong>, ${raw.ceu.illumination}% iluminada, em <strong>${raw.ceu.moonSign}</strong>. Sol em ${raw.ceu.sunSign}.</p>
    <p>${raw.ceu.planets.map((p) => `${p.name} em ${p.sign}${p.retrograde ? ' (retrógrado)' : ''}`).join(', ')}.</p>
    <p>Próximas fases: ${raw.ceu.nextPhases.map((p) => `${p.name} em ${p.date}`).join('; ')}.</p>`;
  }

  if (raw.letras) {
    body += '<h4>📜 As Letras Sagradas:</h4>';
    raw.letras.forEach((d) => {
      body += `<p><strong>${d.label}: ${d.letter.name} (${d.letter.letter})</strong> — ${d.letter.meaning}. Caminho ${d.letter.path}, entre ${d.letter.between}. Arcano: ${d.letter.arcanum}.</p>`;
    });
  }

  if (raw.anjos) {
    const { guardiao, mensageiro } = raw.anjos;
    body += `<h4>👼 Os 72 Anjos:</h4>
    <p>Anjo da guarda: <strong>${guardiao.name}</strong> (${guardiao.number}º, ${guardiao.choir}, dias ${guardiao.period}) — ${guardiao.virtue}.</p>
    <p>Mensageiro desta pergunta: <strong>${mensageiro.name}</strong> (${mensageiro.number}º, ${mensageiro.choir}) — ${mensageiro.virtue}.</p>`;
  }

  if (raw.daimon) {
    body += `<h4>🔥 Daimon: ${raw.daimon.name}</h4>
    <p>${raw.daimon.number}º dos 72, ${raw.daimon.title}. Uma força para conhecer em você, não para temer.</p>
    <p>Quem equilibra: o anjo <strong>${raw.daimon.balancingAngel.name}</strong> — ${raw.daimon.balancingAngel.virtue}.</p>`;
  }

  if (raw.numerology) {
    body += `<h4>🔢 Numerologia da Alma:</h4>
    <p>Caminho de Vida: <strong>${raw.numerology.lifePathNumber}</strong> | Expressão: <strong>${raw.numerology.expressionNumber}</strong> | Desejo da Alma: <strong>${raw.numerology.soulUrgeNumber}</strong><br/>
    ${raw.numerology.summary}</p>`;
  }

  if (raw.cabala) {
    body += `<h4>🌌 Cabala Hermética e Anjo Guardião:</h4>
    <p>Esfera da Árvore da Vida: <strong>${raw.cabala.sephirahName}</strong> | Arcanjo Regente: <strong>${raw.cabala.rulingArchangel}</strong><br/>
    Anjo Guardião: <strong>${raw.cabala.guardianAngel.name}</strong> (${raw.cabala.guardianAngel.choir})<br/>
    <em>Virtude:</em> ${raw.cabala.guardianAngel.virtue}</p>`;
  }

  if (raw.astrology) {
    body += `<h4>🌙 Astrologia e Horário Cósmico:</h4>
    <p>Sol em: <strong>${raw.astrology.sunSign}</strong> (Elemento ${raw.astrology.element}, Modo ${raw.astrology.modality})<br/>
    Fase da Lua: <strong>${raw.astrology.lunarPhase}</strong> — ${raw.astrology.lunarPhaseDescription}<br/>
    Hora Planetária Regente: <strong>${raw.astrology.planetaryHourRuler ? raw.astrology.planetaryHourRuler : 'não calculada porque a hora de nascimento não foi informada'}</strong></p>`;
  }

  return `
    <div class="space-y-4">
      <h3>🎩 Leitura Oracular — Zé Pelintra Carioca</h3>
      <p>Consulente: <strong>${natal.fullName}</strong> — Data de Nascimento: <strong>${natal.birthDate}</strong></p>
      ${body}
      <p><strong>Reflexão de Zé Pelintra Carioca:</strong> Pés no chão, cabeça erguida e olho aberto nos fatos. O jogo aponta tendências e símbolos para ajudar você a enxergar melhor a situação — quem escolhe o próximo passo é sempre você.</p>
    </div>
  `;
}
