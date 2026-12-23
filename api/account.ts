import type { Request, Response } from 'express';
import { requireAuth, verifyUserToken, type AuthenticatedRequest } from '../serverlib/middleware/auth.js';
import { CompleteProfileSchema, DeleteAccountSchema, DiaryEntrySchema } from '../serverlib/validation/schemas.js';
import { firestore, adminAuth } from '../serverlib/_firebaseAdmin.js';
import { logger } from '../serverlib/services/logger.js';
import { SPECIAL_ORDERS } from '../serverlib/services/specialPlanService.js';
import { checkRateLimit, clearRateLimitForUid } from '../serverlib/services/rateLimiter.js';
import { INITIAL_CREDITS } from '../src/config/pricing.js';
import { parseAndValidateDate } from '../src/utils/dateNormalizer.js';
import type { CreditLedgerEntry } from '../src/types/spiritual.js';

/**
 * Completa o cadastro de quem entrou com Google (sem data de nascimento) e dá
 * os créditos de boas-vindas. Só funciona enquanto a data estiver vazia, então
 * não serve para trocar os dados natais nem para ganhar créditos de novo.
 */
async function completeProfile(uid: string, body: unknown, res: Response) {
  const parsed = CompleteProfileSchema.safeParse(body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Confira o nome e a data de nascimento.', details: parsed.error.format() });
  }

  let birthDate: string;
  try {
    birthDate = parseAndValidateDate(parsed.data.birthDate).isoDate;
  } catch (err: any) {
    return res.status(400).json({ error: err.message, code: 'INVALID_BIRTH_DATE' });
  }
  if (birthDate > new Date().toISOString().slice(0, 10)) {
    return res.status(400).json({ error: 'A data de nascimento não pode estar no futuro.', code: 'INVALID_BIRTH_DATE' });
  }

  const natal = { fullName: parsed.data.fullName, birthDate, birthTime: parsed.data.birthTime || null };
  const userRef = firestore.collection('users').doc(uid);
  const welcomeRef = firestore.collection('credit_operations').doc(`welcome_${uid}`);

  const credits = await firestore.runTransaction(async (transaction: any): Promise<number | null> => {
    const userDoc = await transaction.get(userRef);
    const welcomeDoc = await transaction.get(welcomeRef);
    const current = userDoc.exists ? userDoc.data() : null;
    if (!current || current.birthDate) return null;

    const now = new Date().toISOString();
    const previousBalance = Number(current.credits) || 0;
    const bonus = welcomeDoc.exists ? 0 : INITIAL_CREDITS;
    const newBalance = previousBalance + bonus;
    transaction.update(userRef, { ...natal, credits: newBalance, updatedAt: now });

    if (bonus > 0) {
      const id = `led_${crypto.randomUUID()}`;
      const entry: CreditLedgerEntry = {
        id,
        uid,
        type: 'promotion',
        amount: bonus,
        previousBalance,
        newBalance,
        description: 'Boas-vindas ao Portal Zé Pelintra Carioca — 07 créditos iniciais',
        timestamp: now,
      };
      transaction.set(firestore.collection('credit_ledger').doc(id), entry);
      transaction.set(welcomeRef, { uid, ledgerId: id, amount: bonus, newBalance, createdAt: now });
    }
    return newBalance;
  });

  if (credits === null) {
    return res.status(409).json({ error: 'Este cadastro já está completo.', code: 'PROFILE_ALREADY_COMPLETE' });
  }
  return res.status(200).json({ profile: { ...natal, credits } });
}

/**
 * Cria a ficha de quem já tem login mas ainda não tem cadastro (primeira entrada com
 * Google, ou cadastro que caiu no meio). Nasce sem créditos e sem data: o próximo
 * passo é a tela de completar cadastro, que dá as boas-vindas.
 */
async function ensureProfile(req: Request, res: Response) {
  const token = await verifyUserToken(req.headers['authorization']);
  if (!token) return res.status(401).json({ error: 'Entre de novo na sua conta.', code: 'AUTH_REQUIRED' });
  if (!firestore) return res.status(503).json({ error: 'Serviço indisponível agora.', code: 'SERVICE_UNAVAILABLE' });

  const account = typeof adminAuth?.getUser === 'function' ? await adminAuth.getUser(token.uid).catch(() => null) : null;
  const ref = firestore.collection('users').doc(token.uid);
  const profile = await firestore.runTransaction(async (transaction: any) => {
    const doc = await transaction.get(ref);
    if (doc.exists) return doc.data();
    const now = new Date().toISOString();
    const verified = Boolean(account?.emailVerified);
    const fresh = {
      uid: token.uid,
      fullName: String(account?.displayName || 'Consulente').slice(0, 150),
      email: String(account?.email || token.email || '').toLowerCase().slice(0, 180),
      phone: '',
      birthDate: '',
      birthTime: null,
      timezone: 'America/Sao_Paulo',
      credits: 0,
      isBlocked: false,
      isVerified: verified,
      emailVerified: verified,
      phoneVerified: false,
      mfaEnabled: false,
      antiFraudScore: 0,
      deviceFingerprint: 'web',
      role: 'user',
      createdAt: now,
      updatedAt: now,
    };
    transaction.set(ref, fresh);
    return fresh;
  });
  return res.status(200).json({ profile });
}

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');

  if (req.method === 'POST' && req.query?.action === 'ensure_profile') {
    try {
      return await ensureProfile(req, res);
    } catch (err) {
      logger.error('Could not create missing profile', err);
      return res.status(500).json({ error: 'Não foi possível abrir seu cadastro agora. Tente de novo em um minuto.' });
    }
  }

  const authReq = req as AuthenticatedRequest;
  const isAuthed = await requireAuth(authReq, res);
  if (!isAuthed) return;

  const user = authReq.user!;
  const action = (req.query?.action as string) || req.body?.action || 'export_data';

  try {
    if (action === 'export_data') {
      // LGPD: Data portability / access
      const readingsSnap = await firestore.collection('readings').where('uid', '==', user.uid).get();
      const readings = readingsSnap.docs.map((d: any) => d.data());

      const ledgerSnap = await firestore.collection('credit_ledger').where('uid', '==', user.uid).get();
      const ledger = ledgerSnap.docs.map((d: any) => d.data());

      const diarySnap = await firestore.collection('diary').where('userId', '==', user.uid).get();
      const diary = diarySnap.docs.map((d: any) => d.data());

      const ordersSnap = await firestore.collection('payment_orders').where('uid', '==', user.uid).get();
      const orders = ordersSnap.docs.map((d: any) => {
        const o = d.data();
        return {
          orderId: o.orderId,
          planName: o.planName,
          expectedAmount: o.expectedAmount,
          currency: o.currency,
          status: o.status,
          createdAt: o.createdAt,
        };
      });

      const specialSnap = await firestore.collection(SPECIAL_ORDERS).where('uid', '==', user.uid).get();
      for (const d of specialSnap.docs) {
        const o = d.data();
        orders.push({ orderId: o.orderId, planName: o.planName, expectedAmount: o.expectedAmount, currency: o.currency, status: o.status, createdAt: o.createdAt });
      }

      let spiritualProfile = null;
      try {
        const sDoc = await firestore.collection('spiritual_profiles').doc(user.uid).get();
        if (sDoc.exists) spiritualProfile = sDoc.data();
      } catch {
        // ignore
      }

      let spiritualHistory = null;
      try {
        const hDoc = await firestore.collection('spiritual_history').doc(user.uid).get();
        if (hDoc.exists) spiritualHistory = hDoc.data();
      } catch {
        // ignore
      }

      return res.status(200).json({
        userProfile: {
          fullName: user.fullName,
          email: user.email,
          birthDate: user.birthDate,
          birthTime: user.birthTime || null,
          credits: user.credits,
          createdAt: user.createdAt,
        },
        spiritualProfile,
        spiritualHistory,
        readings,
        creditLedger: ledger,
        diaryEntries: diary,
        paymentOrders: orders,
        exportedAt: new Date().toISOString(),
      });
    }

    if (action === 'complete_profile' && req.method === 'POST') {
      return await completeProfile(user.uid, req.body, res);
    }

    // O diário passa pelo servidor: as regras do banco só aceitam gravação de e-mail
    // verificado, e quem se cadastra com senha não recebe e-mail de verificação.
    if (action === 'diary_add' && req.method === 'POST') {
      const limit = await checkRateLimit(`diary_${user.uid}`, 20, 60_000);
      if (!limit.allowed) return res.status(429).json({ error: 'Muitos registros seguidos. Aguarde um minuto.' });
      const parsed = DiaryEntrySchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Preencha o título e o relato (até 10 mil letras).' });
      const now = new Date().toISOString();
      const entry = { id: `diary_${crypto.randomUUID()}`, userId: user.uid, ...parsed.data, date: now, createdAt: now };
      await firestore.collection('diary').doc(entry.id).set(entry);
      return res.status(200).json({ entry });
    }

    if (action === 'diary_delete' && req.method === 'POST') {
      const id = String(req.body?.id || '');
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return res.status(400).json({ error: 'Registro inválido.' });
      const ref = firestore.collection('diary').doc(id);
      const doc = await ref.get();
      if (doc.exists && doc.data()?.userId !== user.uid) return res.status(404).json({ error: 'Registro não encontrado.' });
      if (doc.exists) await ref.delete();
      return res.status(200).json({ deleted: true });
    }

    // Apaga conversas e leituras do histórico, só as da própria pessoa.
    if (action === 'reading_delete' && req.method === 'POST') {
      const ids = Array.isArray(req.body?.ids) ? [...new Set(req.body.ids.map(String))] as string[] : [];
      if (ids.length === 0 || ids.length > 100 || ids.some((id) => !/^[a-zA-Z0-9_-]{1,128}$/.test(id))) {
        return res.status(400).json({ error: 'Conversa inválida.' });
      }
      const limit = await checkRateLimit(`reading_delete_${user.uid}`, 30, 60_000);
      if (!limit.allowed) return res.status(429).json({ error: 'Calma aí, muita coisa de uma vez. Espera um minutinho.' });
      const docs = await Promise.all(ids.map((id) => firestore.collection('readings').doc(id).get()));
      if (docs.some((d: any) => d.exists && d.data()?.uid !== user.uid)) return res.status(404).json({ error: 'Conversa não encontrada.' });
      await Promise.all(ids.filter((_id, i) => docs[i].exists).map((id) => firestore.collection('readings').doc(id).delete()));
      return res.status(200).json({ deleted: ids.length });
    }

    if (action === 'delete_account' && req.method === 'POST') {
      const parseResult = DeleteAccountSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          error: 'Para confirmar a exclusão, envie exatamente a frase de confirmação: QUERO_EXCLUIR_MINHA_CONTA',
        });
      }

      // 1. Delete personal diary entries
      const diaryDocs = await firestore.collection('diary').where('userId', '==', user.uid).get();
      for (const d of diaryDocs.docs) {
        await d.ref.delete();
      }

      // 2. Delete all oracle readings and interpretations to purge personal questions and natal data
      const readingsDocs = await firestore.collection('readings').where('uid', '==', user.uid).get();
      for (const r of readingsDocs.docs) {
        await r.ref.delete();
      }

      // 3. Delete spiritual profiles and living history
      try {
        await firestore.collection('spiritual_profiles').doc(user.uid).delete();
        await firestore.collection('spiritual_history').doc(user.uid).delete();
      } catch {
        // ignore
      }

      // 3b. LGPD: Permanently purge technical idempotency and operation documents carrying user UID
      try {
        const idempDocs = await firestore.collection('reading_idempotency').where('uid', '==', user.uid).get();
        for (const doc of idempDocs.docs) {
          await doc.ref.delete();
        }
      } catch {
        // ignore
      }

      try {
        const creditOpDocs = await firestore.collection('credit_operations').where('uid', '==', user.uid).get();
        for (const doc of creditOpDocs.docs) {
          await doc.ref.delete();
        }
      } catch {
        // ignore
      }

      try {
        const oracleOpDocs = await firestore.collection('oracle_operations').where('uid', '==', user.uid).get();
        for (const doc of oracleOpDocs.docs) {
          await doc.ref.delete();
        }
      } catch {
        // ignore
      }

      clearRateLimitForUid(user.uid);

      // 4. True anonymization of tax/financial records (Art. 16, I e II da LGPD):
      // Retain financial ledger entries strictly for tax compliance, but detach the user UID and PII irreversibly.
      const paymentDocs = await firestore.collection('payment_orders').where('uid', '==', user.uid).get();
      const specialDocs = await firestore.collection(SPECIAL_ORDERS).where('uid', '==', user.uid).get();
      for (const p of [...paymentDocs.docs, ...specialDocs.docs]) {
        await p.ref.set({
          uid: '[TITULAR_EXCLUIDO_LGPD]',
          userEmail: '[anonimizado@lgpd.invalid]',
          anonymizedAt: new Date().toISOString(),
        }, { merge: true });
      }

      const ledgerDocs = await firestore.collection('credit_ledger').where('uid', '==', user.uid).get();
      for (const l of ledgerDocs.docs) {
        await l.ref.set({
          uid: '[TITULAR_EXCLUIDO_LGPD]',
          description: '[Registro Fiscal/Contábil Retido por Lei - Identidade Pessoal Excluída]',
          metadata: {},
        }, { merge: true });
      }

      // 5. Permanently delete user document from firestore
      await firestore.collection('users').doc(user.uid).delete();

      // 6. Delete authentication credential from Firebase Auth
      if (adminAuth && typeof adminAuth.deleteUser === 'function') {
        try {
          await adminAuth.deleteUser(user.uid);
        } catch (e) {
          logger.warn('Failed to delete auth user from Firebase Auth:', { uid: user.uid });
        }
      }

      logger.security('Account and personal data permanently purged under LGPD (tax records detached of identity)', { uid: user.uid });

      return res.status(200).json({
        success: true,
        message: 'Sua conta, histórico de consultas, diário e dados de identificação foram excluídos permanentemente. Registros fiscais foram desvinculados de sua identidade e anonimizados conforme exigência legal.',
      });
    }

    return res.status(400).json({ error: 'Ação não reconhecida.' });
  } catch (err: any) {
    logger.error('Account management error', err);
    return res.status(500).json({ error: 'Erro ao processar solicitação de conta.' });
  }
}
