import { describe, it, expect, vi, beforeEach } from 'vitest';

const ia = vi.hoisted(() => ({ text: '' }));
vi.mock('../serverlib/services/geminiService.js', async (orig) => ({
  ...(await orig<any>()),
  executeGeminiWithFallback: async () => ({ text: ia.text, modelUsed: ia.text ? 'm' : 'all_models_failed', attempts: 1, fallbackLevel: 0, latencyMs: 1, isFallback: false }),
}));

import reading from '../api/reading.js';
import chat from '../api/chat.js';
import rag from '../api/rag.js';
import createPayment from '../api/create-payment.js';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import { settleCreditOrder } from '../serverlib/services/paymentService.js';
import { careReply, CRISIS_REPLY, isCrisisMessage } from '../serverlib/services/careService.js';

const call = async (handler: any, uid: string, req: any) => {
  const out: any = { status: 200, json: null };
  const res: any = { status(c: number) { out.status = c; return res; }, json(b: any) { out.json = b; return res; }, setHeader: () => res };
  await handler({ method: 'POST', query: {}, body: {}, socket: {}, headers: { authorization: `Bearer test_token_${uid}` }, ...req }, res);
  return out;
};
const user = (uid: string, credits: number, role = 'user') =>
  firestore.collection('users').doc(uid).set({ uid, fullName: 'Ana Souza', email: `${uid}@x.com`, birthDate: '1990-05-15', credits, role, isBlocked: false });
const credits = async (uid: string) => (await firestore.collection('users').doc(uid).get()).data().credits;

beforeEach(() => { ia.text = ''; });

describe('auditoria final', () => {
  it('sem resposta, a consulta e o chat não cobram', async () => {
    await user('aud1', 20);
    const r = await call(reading, 'aud1', { body: { type: 'tarot', question: 'Meu trabalho?', idempotencyKey: 'aud-r1' } });
    expect(r.status).toBe(500);
    expect(r.json).toMatchObject({ refunded: true, newCreditsBalance: 20 });
    const c = await call(chat, 'aud1', { body: { message: 'Vou conseguir trabalho este mês?', idempotencyKey: 'aud-c1' } });
    expect(c.status).toBe(503);
    expect(await credits('aud1')).toBe(20);
    expect(`${r.json.error} ${c.json.error}`).not.toMatch(/intelig|símbol/i);
  });

  it('com resposta, a consulta cobra 5', async () => {
    await user('aud2', 20);
    ia.text = 'Leitura pronta.';
    const r = await call(reading, 'aud2', { body: { type: 'tarot', question: 'Meu trabalho?', idempotencyKey: 'aud-r2' } });
    expect(r.status).toBe(200);
    expect(await credits('aud2')).toBe(15);
  });

  it('a busca no texto do livro é só do administrador, e a estante não é', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    try {
      await user('aud3', 0);
      const busca = await call(rag, 'aud3', { query: { action: 'query' }, body: { query: 'oferenda exu', limit: 20 } });
      expect(busca.status).toBe(403);
      const estante = await call(rag, 'aud3', { method: 'GET', query: { action: 'catalog' } });
      expect(estante.json.canManage).toBe(false);
      await user('admin_aud', 0, 'admin');
      expect((await call(rag, 'admin_aud', { method: 'GET', query: { action: 'catalog' } })).json.canManage).toBe(true);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('o mesmo pedido só é reaproveitado para o mesmo plano', async () => {
    await user('aud4', 0);
    await firestore.collection('payment_orders').doc('ord_a').set({ orderId: 'ord_a', uid: 'aud4', planId: 'prata', idempotencyKey: 'k-pay', status: 'pending', initPoint: 'https://mp/prata' });
    const r = await call(createPayment, 'aud4', { body: { planId: 'diamante', idempotencyKey: 'k-pay' } });
    expect(r.json.orderId).not.toBe('ord_a');
  });

  it('pagou duas vezes o mesmo pedido: cada pagamento credita uma vez', async () => {
    await user('aud5', 0);
    await firestore.collection('payment_orders').doc('ord_d').set({ orderId: 'ord_d', uid: 'aud5', planId: 'prata', expectedAmount: 50, currency: 'BRL', expectedCredits: 30, status: 'pending' });
    const pago = { currency_id: 'BRL', transaction_amount: 50 };
    for (const id of ['p-1', 'p-1', 'p-2', 'p-2', 'p-1']) await settleCreditOrder('ord_d', id, pago);
    expect(await credits('aud5')).toBe(60);
    expect((await settleCreditOrder('ord_d', 'p-3', { ...pago, transaction_amount: 1 })).http).toBe(400);
    expect(await credits('aud5')).toBe(60);
  });

  it('ameaça de outra pessoa indica 190 e 180; dor própria continua com o CVV', () => {
    for (const m of ['meu ex quer me matar', 'Ele ameaçou me matar']) {
      expect(isCrisisMessage(m)).toBe(true);
      expect(careReply(m)).toMatch(/190[\s\S]*180[\s\S]*188/);
    }
    expect(careReply('eu quero me matar')).toBe(CRISIS_REPLY);
    expect(careReply('não quero mais viver')).toBe(CRISIS_REPLY);
  });
});
