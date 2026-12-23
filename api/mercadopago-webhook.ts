import type { Request, Response } from 'express';
import crypto from 'crypto';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import { noteProviderStatus, settleCreditOrder } from '../serverlib/services/paymentService.js';
import { logger } from '../serverlib/services/logger.js';
import { settleSpecialOrder } from '../serverlib/services/specialPlanService.js';

function extractPaymentId(req: Request): string | null {
  // `body.id` é o número do aviso, não do pagamento: usar ele perderia a compra.
  const id =
    (req.query?.['data.id'] as string) ||
    req.body?.data?.id ||
    (req.query?.id as string) ||
    (req.query?.payment_id as string);
  return id ? String(id) : null;
}

export function verifyMercadoPagoSignature(
  xSignatureHeader: string | undefined,
  xRequestId: string | undefined,
  dataId: string,
  secretKey: string
): boolean {
  if (!xSignatureHeader || !xRequestId || !secretKey) {
    return false;
  }

  // Parse x-signature: "ts=1700000000,v1=abcdef..."
  const parts = xSignatureHeader.split(',');
  let ts = '';
  let v1Hash = '';

  for (const part of parts) {
    const [key, val] = part.trim().split('=');
    if (key === 'ts') ts = val;
    if (key === 'v1') v1Hash = val;
  }

  if (!ts || !v1Hash) {
    return false;
  }

  // O Mercado Pago repete o aviso por dias quando não consegue entregar. Repetir não
  // credita de novo: o valor vem da API deles e cada pagamento só entra uma vez.
  // Mercado Pago manifest format: "id:<data.id>;request-id:<x-request-id>;ts:<ts>;"
  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const computedHash = crypto.createHmac('sha256', secretKey).update(manifest).digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(computedHash, 'hex'), Buffer.from(v1Hash, 'hex'));
  } catch {
    return false;
  }
}

export default async function handler(req: Request, res: Response) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  // Avisos de outros assuntos (merchant_order, plano, assinatura...) não são pagamento.
  const topic = String(req.body?.type || req.query?.type || req.query?.topic || req.body?.topic || 'payment');
  if (topic !== 'payment') {
    return res.status(200).json({ received: true, ignored: true, reason: 'not_a_payment' });
  }

  const paymentId = extractPaymentId(req);
  if (!paymentId) {
    return res.status(200).json({ received: true, ignored: true, reason: 'missing_payment_id' });
  }

  const webhookSecret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;
  const xSignature = req.headers['x-signature'] as string | undefined;
  const xRequestId = req.headers['x-request-id'] as string | undefined;
  const isProduction = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';

  // In production: secret is mandatory. Fail closed!
  if (isProduction && (!webhookSecret || webhookSecret === 'MY_WEBHOOK_SECRET')) {
    logger.error('CRITICAL PRODUCTION FAIL-CLOSED: MERCADO_PAGO_WEBHOOK_SECRET is missing or placeholder.');
    return res.status(503).json({ error: 'Configuração de segurança do webhook indisponível.' });
  }

  // Strict signature verification when webhook secret is configured
  if (webhookSecret && webhookSecret !== 'MY_WEBHOOK_SECRET') {
    const isValid = verifyMercadoPagoSignature(xSignature, xRequestId, paymentId, webhookSecret);
    if (!isValid) {
      logger.error('MERCADO PAGO WEBHOOK: Invalid HMAC signature rejected with 401', {
        paymentId,
        xRequestId,
      });
      return res.status(401).json({ error: 'Assinatura inválida do webhook Mercado Pago.' });
    }
  }

  const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
  const isTestEnv = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);

  if (!accessToken || accessToken === 'MY_ACCESS_TOKEN') {
    if (isTestEnv || process.env.ENABLE_MOCK_PAYMENT === 'true') {
      logger.warn('Webhook received in test/mock mode without live MP credentials', { paymentId });
      return res.status(200).json({ received: true, simulated: true });
    }

    logger.error('Webhook received but MERCADO_PAGO_ACCESS_TOKEN is missing in production', new Error('MISSING_ACCESS_TOKEN'));
    return res.status(503).json({ error: 'Serviço de pagamento indisponível.' });
  }

  if (!firestore) {
    return res.status(503).json({ error: 'Banco de dados indisponível.' });
  }

  try {
    // 1. Query Mercado Pago payment details
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const paymentInfo: any = await mpRes.json().catch(() => ({}));

    if (!mpRes.ok) {
      logger.error('Failed to query Mercado Pago payment API', { status: mpRes.status, paymentId });
      // Pagamento inexistente (teste do painel): encerra. Outra falha: pede para o Mercado Pago avisar de novo.
      if (mpRes.status === 404 || mpRes.status === 400) return res.status(200).json({ received: true, error: 'mp_fetch_failed' });
      return res.status(503).json({ error: 'mp_fetch_failed' });
    }

    // 2. Check payment status
    if (paymentInfo.status !== 'approved') {
      logger.info('Mercado Pago payment not approved yet', { paymentId, status: paymentInfo.status });
      if (paymentInfo.external_reference) await noteProviderStatus(String(paymentInfo.external_reference), String(paymentId), String(paymentInfo.status));
      return res.status(200).json({ received: true, status: paymentInfo.status });
    }

    // 3. Extract orderId from external_reference or metadata
    const metadata = paymentInfo.metadata || {};
    const orderId = paymentInfo.external_reference || metadata.order_id || metadata.orderId;

    if (!orderId) {
      logger.error('Mercado Pago reconciliation failed: missing external_reference / orderId', { paymentId });
      return res.status(400).json({ error: 'Identificador do pedido (external_reference) ausente.' });
    }

    // Plano Especial (tarot): pedido avulso, NÃO credita créditos
    if (String(orderId).startsWith('esp_')) {
      const result = await settleSpecialOrder(firestore, String(orderId), String(paymentId), paymentInfo);
      logger.security('Special plan payment reconciled', { orderId, paymentId, result });
      if (result === 'order_missing') return res.status(400).json({ error: 'Pedido interno não encontrado no portal.' });
      return res.status(200).json({ received: true, special: true, credited: false, result });
    }

    // 4. Confere pedido, moeda e valor e credita uma única vez
    const settled = await settleCreditOrder(String(orderId), String(paymentId), paymentInfo);
    return res.status(settled.http).json(settled.body);
  } catch (err: any) {
    logger.error('Error processing Mercado Pago webhook', err);
    return res.status(500).json({ error: 'Erro interno ao processar webhook.' });
  }
}
