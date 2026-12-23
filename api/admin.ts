import type { Request, Response } from 'express';
import { requireAdmin, type AuthenticatedRequest } from '../serverlib/middleware/auth.js';
import { UpdateCreditsSchema, BlockUserSchema } from '../serverlib/validation/schemas.js';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import { reconcileOrder } from '../serverlib/services/paymentService.js';
import { SPECIAL_ORDERS } from '../serverlib/services/specialPlanService.js';
import { logger } from '../serverlib/services/logger.js';
import type { CreditLedgerEntry } from '../src/types/spiritual.js';

const MAX_USERS = 1000;

/** Data guardada como texto ou como Timestamp do Firestore (contas criadas pelo Google). */
function isoDate(value: any): string | undefined {
  if (!value) return undefined;
  if (typeof value.toDate === 'function') return value.toDate().toISOString();
  return String(value);
}

const newestFirst = (field: string) => (a: any, b: any) => String(b[field] || '').localeCompare(String(a[field] || ''));

/** Nome de quem aparece nas listas, para o painel não mostrar só um código. */
async function userNames(uids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(uids.filter((u) => u && !u.startsWith('[')))];
  const docs = await Promise.all(unique.map((uid) => firestore.collection('users').doc(uid).get()));
  return new Map(docs.map((d: any, i): [string, string] => [unique[i], d.exists ? d.data()?.fullName || d.data()?.email || '' : '(conta excluída)']));
}

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');

  const authReq = req as AuthenticatedRequest;
  const isAdmin = await requireAdmin(authReq, res);
  if (!isAdmin) return;

  const action = (req.query?.action as string) || req.body?.action || 'list_users';

  try {
    if (action === 'list_users') {
      const snapshot = await firestore.collection('users').limit(MAX_USERS).get();
      const users = snapshot.docs.map((doc: any) => {
        const d = doc.data();
        return {
          uid: d.uid || doc.id,
          fullName: d.fullName,
          email: d.email,
          phone: d.phone,
          birthDate: d.birthDate,
          birthTime: d.birthTime,
          credits: d.credits,
          lastPlanId: d.lastPlanId,
          isBlocked: Boolean(d.isBlocked),
          role: d.role,
          createdAt: isoDate(d.createdAt),
        };
      }).sort(newestFirst('createdAt'));
      return res.status(200).json({ users, hasMore: snapshot.docs.length === MAX_USERS });
    }

    if (action === 'list_ledger') {
      const snapshot = await firestore.collection('credit_ledger').orderBy('timestamp', 'desc').limit(200).get();
      const rows = snapshot.docs.map((doc: any) => ({ ...doc.data(), id: doc.data().id || doc.id, timestamp: isoDate(doc.data().timestamp) }));
      const names = await userNames(rows.map((r: any) => r.uid));
      return res.status(200).json({ entries: rows.map((r: any) => ({ ...r, userName: names.get(r.uid) })) });
    }

    if (action === 'list_orders') {
      const [credits, special] = await Promise.all(
        ['payment_orders', SPECIAL_ORDERS].map((name) => firestore.collection(name).orderBy('createdAt', 'desc').limit(100).get())
      );
      const orders = [...credits.docs, ...special.docs].map((doc: any) => {
        const o = doc.data();
        return {
          orderId: o.orderId || doc.id,
          kind: String(o.orderId || doc.id).startsWith('esp_') ? 'especial' : 'creditos',
          uid: o.uid,
          userEmail: o.userEmail,
          planName: o.planName,
          expectedAmount: o.expectedAmount,
          expectedCredits: o.expectedCredits,
          status: o.status,
          providerStatus: o.providerStatus,
          providerPaymentId: o.providerPaymentId,
          createdAt: isoDate(o.createdAt),
          paidAt: isoDate(o.creditedAt || o.paidAt),
        };
      }).sort(newestFirst('createdAt'));
      const names = await userNames(orders.map((o: any) => o.uid));
      return res.status(200).json({ orders: orders.map((o: any) => ({ ...o, userName: names.get(o.uid) })) });
    }

    // Cliente diz que pagou: confere no Mercado Pago e libera se estiver aprovado.
    if (action === 'check_order' && req.method === 'POST') {
      const orderId = String(req.body?.orderId || '');
      if (!/^(ord|esp)_[a-f0-9-]{32,36}$/.test(orderId)) return res.status(400).json({ error: 'Pedido inválido.' });
      const checked = await reconcileOrder(orderId);
      logger.security('Admin checked order at Mercado Pago', { orderId, status: checked.status, byAdmin: authReq.user?.email });
      return res.status(200).json(checked);
    }

    if (action === 'update_credits') {
      const parseResult = UpdateCreditsSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: 'Parâmetros inválidos.', details: parseResult.error.format() });
      }

      const { targetUid, creditsDelta, reason } = parseResult.data;
      const ledgerId = `adm_${crypto.randomUUID()}`;
      let newBalance = 0;

      await firestore.runTransaction(async (transaction: any) => {
        const userRef = firestore.collection('users').doc(targetUid);
        const userSnap = await transaction.get(userRef);
        if (!userSnap.exists) {
          throw new Error('USER_NOT_FOUND');
        }
        const currentBalance = userSnap.data()?.credits || 0;
        newBalance = Math.max(0, currentBalance + creditsDelta);

        const ledgerEntry: CreditLedgerEntry = {
          id: ledgerId,
          uid: targetUid,
          type: 'admin_adjustment',
          amount: newBalance - currentBalance, // o que mudou de verdade: o saldo não fica negativo
          previousBalance: currentBalance,
          newBalance,
          description: `Ajuste administrativo: ${reason}`,
          timestamp: new Date().toISOString(),
        };

        transaction.update(userRef, { credits: newBalance, updatedAt: new Date().toISOString() });
        transaction.set(firestore.collection('credit_ledger').doc(ledgerId), ledgerEntry);
      });

      logger.security('Admin adjusted user credits', { targetUid, delta: creditsDelta, reason, byAdmin: authReq.user?.email });
      return res.status(200).json({ success: true, newBalance });
    }

    if (action === 'block_user') {
      const parseResult = BlockUserSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: 'Parâmetros inválidos.', details: parseResult.error.format() });
      }

      const { targetUid, isBlocked, reason } = parseResult.data;
      if (isBlocked && targetUid === authReq.user?.uid) {
        return res.status(400).json({ error: 'Você não pode bloquear a sua própria conta de administrador.' });
      }
      const targetRef = firestore.collection('users').doc(targetUid);
      if (!(await targetRef.get()).exists) return res.status(404).json({ error: 'Usuário não encontrado.' });
      await targetRef.update({ isBlocked, updatedAt: new Date().toISOString() });

      logger.security('Admin toggled user block status', { targetUid, isBlocked, reason, byAdmin: authReq.user?.email });
      return res.status(200).json({ success: true, isBlocked });
    }

    return res.status(400).json({ error: 'Ação administrativa não reconhecida.' });
  } catch (err: any) {
    logger.error('Admin API error', err);
    if (err?.message === 'USER_NOT_FOUND') return res.status(404).json({ error: 'Usuário não encontrado.' });
    return res.status(500).json({ error: 'Erro ao executar ação administrativa.' });
  }
}
