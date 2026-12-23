import { firestore } from '../_firebaseAdmin.js';
import type { PaymentOrder } from '../../src/types/spiritual.js';
import { addPurchaseCredits } from './creditService.js';
import { logger } from './logger.js';
import { SPECIAL_ORDERS, settleSpecialOrder } from './specialPlanService.js';

const PRODUCTION_URL = 'https://z-pelintra-carioca.vercel.app';

/** Endereço do site para o Mercado Pago voltar e avisar. Nunca cai em localhost na produção. */
export function siteUrl(): string {
  const configured = (process.env.PUBLIC_SITE_URL || process.env.APP_BASE_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\//.test(configured)) return configured;
  const isProduction = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
  return isProduction ? PRODUCTION_URL : 'http://localhost:3000';
}

export interface SettleResult { http: number; body: Record<string, unknown> }

/** Credita um pagamento aprovado uma única vez, conferindo pedido, moeda e valor. */
export async function settleCreditOrder(orderId: string, paymentId: string, paymentInfo: any): Promise<SettleResult> {
  const orderRef = firestore.collection('payment_orders').doc(orderId);
  const orderDoc = await orderRef.get();
  if (!orderDoc.exists) {
    logger.error('Mercado Pago reconciliation failed: internal order record not found in Firestore', { orderId, paymentId });
    return { http: 400, body: { error: 'Pedido interno não encontrado no portal.' } };
  }
  const order = orderDoc.data() as PaymentOrder;
  if (!order.uid) {
    logger.error('Order missing UID', { orderId });
    return { http: 400, body: { error: 'Pedido sem usuário associado.' } };
  }
  if (paymentInfo.currency_id !== 'BRL' || order.currency !== 'BRL') {
    logger.error('Currency mismatch during payment reconciliation', { orderId, received: paymentInfo.currency_id });
    return { http: 400, body: { error: 'Moeda não aceita.' } };
  }
  const paid = Number(paymentInfo.transaction_amount);
  if (!Number.isFinite(paid) || Math.abs(paid - Number(order.expectedAmount)) > 0.01) {
    logger.error('Amount mismatch during payment reconciliation', { orderId, paymentId, expected: order.expectedAmount, paid });
    return { http: 400, body: { error: 'Valor pago diverge do valor esperado do plano.' } };
  }
  if (!order.expectedCredits || order.expectedCredits <= 0) {
    logger.error('Order credits quantity invalid', { orderId, credits: order.expectedCredits });
    return { http: 400, body: { error: 'Quantidade de créditos do pedido inválida.' } };
  }
  if (order.status === 'credited') {
    const credited = (order as any).providerPaymentId;
    if (credited && String(credited) !== paymentId) {
      // Pagou duas vezes o mesmo link: o dinheiro entrou, então os créditos também entram (uma vez por pagamento).
      const extra = await addPurchaseCredits({ uid: order.uid, amount: order.expectedCredits, paymentId, planId: order.planId });
      await orderRef.set({ extraPaymentId: paymentId, updatedAt: new Date().toISOString() }, { merge: true });
      logger.security('Second payment of the same order credited', { orderId, paymentId });
      return { http: 200, body: { received: true, credited: true, newBalance: extra.newBalance } };
    }
    return { http: 200, body: { received: true, alreadyCredited: true } };
  }

  const credit = await addPurchaseCredits({ uid: order.uid, amount: order.expectedCredits, paymentId, planId: order.planId });
  const now = new Date().toISOString();
  await orderRef.set({ status: 'credited', providerPaymentId: paymentId, providerStatus: 'approved', creditedAt: now, updatedAt: now }, { merge: true });
  logger.security('Payment reconciled and credited successfully', { orderId, paymentId, uid: order.uid, creditsGranted: order.expectedCredits, newBalance: credit.newBalance });
  return { http: 200, body: { received: true, credited: true, newBalance: credit.newBalance } };
}

/** Guarda a situação informada pelo Mercado Pago (pendente, recusado, devolvido...) para o painel. */
export async function noteProviderStatus(orderId: string, paymentId: string, status: string): Promise<void> {
  const ref = firestore.collection(orderId.startsWith('esp_') ? SPECIAL_ORDERS : 'payment_orders').doc(orderId);
  const doc = await ref.get();
  if (!doc.exists) return;
  await ref.set({ providerStatus: status, providerPaymentId: paymentId, updatedAt: new Date().toISOString() }, { merge: true });
}

/**
 * Pergunta ao Mercado Pago se o pedido foi pago e libera na hora. É a segunda
 * garantia: se o aviso automático falhar, a compra não se perde.
 */
export async function reconcileOrder(orderId: string): Promise<{ found: boolean; status?: string; result?: SettleResult['body'] | string }> {
  const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
  if (!accessToken || accessToken === 'MY_ACCESS_TOKEN') return { found: false };
  const res = await fetch(
    `https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(orderId)}&sort=date_created&criteria=desc`,
    { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(12_000) }
  );
  if (!res.ok) throw new Error(`MP_SEARCH_${res.status}`);
  const body: any = await res.json();
  const payments: any[] = (Array.isArray(body?.results) ? body.results : []).filter((p: any) => p?.external_reference === orderId);
  if (payments.length === 0) return { found: false };
  const approved = payments.find((p) => p.status === 'approved');
  if (!approved) {
    await noteProviderStatus(orderId, String(payments[0].id), String(payments[0].status));
    return { found: true, status: String(payments[0].status) };
  }
  const paymentId = String(approved.id);
  if (orderId.startsWith('esp_')) {
    return { found: true, status: 'approved', result: await settleSpecialOrder(firestore, orderId, paymentId, approved) };
  }
  return { found: true, status: 'approved', result: (await settleCreditOrder(orderId, paymentId, approved)).body };
}
