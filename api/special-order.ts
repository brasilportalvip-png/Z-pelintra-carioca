import type { Request, Response } from 'express';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import { logger } from '../serverlib/services/logger.js';
import { reconcileOrder } from '../serverlib/services/paymentService.js';
import { checkRateLimit } from '../serverlib/services/rateLimiter.js';
import { SPECIAL_ORDERS } from '../serverlib/services/specialPlanService.js';

/** Situação do pedido especial (tela "envie o comprovante"). Sem dados pessoais. */
export default async function handler(req: Request, res: Response) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método não permitido.' });
  const id = String(req.query?.id || '');
  if (!/^esp_[a-f0-9]{32}$/.test(id)) return res.status(400).json({ error: 'Pedido inválido.' });
  if (!firestore) return res.status(503).json({ error: 'Banco de dados indisponível.' });
  const ref = firestore.collection(SPECIAL_ORDERS).doc(id);
  let snap = await ref.get();
  // Ainda não confirmado: pergunta direto ao Mercado Pago, no máximo uma vez a cada 10 segundos por pedido.
  if (snap.exists && snap.data()?.status === 'pending' && (await checkRateLimit(`esp_check_${id}`, 1, 10_000)).allowed) {
    try {
      if ((await reconcileOrder(id)).found) snap = await ref.get();
    } catch (err) {
      logger.warn('Could not check special order at Mercado Pago', { id, error: String(err) });
    }
  }
  if (!snap.exists) return res.status(404).json({ error: 'Pedido não encontrado.' });
  const o = snap.data() || {};
  const status = o.status === 'pending' && ['rejected', 'cancelled'].includes(o.providerStatus) ? 'rejected' : o.status;
  return res.status(200).json({ success: true, data: { orderId: id, planId: o.planId, status, paid: o.status === 'paid', paymentId: o.providerPaymentId || null } });
}
