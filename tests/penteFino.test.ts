import crypto from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import account from '../api/account.js';
import admin from '../api/admin.js';
import { classifyChatMessageType } from '../api/chat.js';
import createPayment from '../api/create-payment.js';
import webhook from '../api/mercadopago-webhook.js';
import register from '../api/register.js';
import specialOrder from '../api/special-order.js';
import { adminAuth, firestore } from '../serverlib/_firebaseAdmin.js';
import { debitCredits } from '../serverlib/services/creditService.js';
import { recoverStuckOperation } from '../serverlib/services/operationService.js';
import { siteUrl } from '../serverlib/services/paymentService.js';
import { calculateAstrology } from '../src/oraculos/astrologyEngine.js';
import { classifyIntent, mentions } from '../src/oraculos/intentClassifier.js';
import { getTemporalContext } from '../src/oraculos/temporalEngine.js';
import { formatBirthDate, parseReading, readingToPrintHtml } from '../src/utils/readingText.js';

const call = async (handler: any, req: any) => {
  let code = 0;
  let json: any;
  const res: any = { setHeader() {}, status(c: number) { code = c; return this; }, json(b: any) { json = b; return this; } };
  await handler({ method: 'POST', query: {}, body: {}, headers: {}, socket: {}, ...req }, res);
  return { code, json };
};
const as = (uid: string) => ({ authorization: `Bearer test_token_${uid}` });
const db = (col: string, id: string) => firestore.collection(col).doc(id);
const person = (uid: string, extra = {}) => ({ uid, fullName: 'Ana Souza', email: `${uid}@x.com`, birthDate: '1990-05-15', credits: 7, isBlocked: false, role: 'user', createdAt: '2026-01-01', ...extra });

describe('Pagamento: nenhuma compra se perde', () => {
  const orderId = `ord_${crypto.randomUUID()}`;
  let payment: any;
  let apiStatus = 200;
  beforeEach(async () => {
    apiStatus = 200;
    payment = { id: 777, status: 'approved', currency_id: 'BRL', transaction_amount: 50, external_reference: orderId };
    vi.stubEnv('MERCADO_PAGO_ACCESS_TOKEN', 'token-de-teste');
    vi.stubEnv('MERCADO_PAGO_WEBHOOK_SECRET', 'segredo');
    vi.stubGlobal('fetch', async (url: string) => ({
      ok: apiStatus === 200, status: apiStatus,
      json: async () => (String(url).includes('/search') ? { results: payment ? [payment] : [] } : payment),
    }));
    payment.id = Math.floor(Math.random() * 1e9);
    await db('users', 'comprador').set(person('comprador'));
    await db('payment_orders', orderId).set({ orderId, uid: 'comprador', planId: 'prata', expectedAmount: 50, expectedCredits: 30, currency: 'BRL', status: 'pending' });
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  const notify = (over: any = {}, ageMs = 0) => {
    const ts = String(Math.floor((Date.now() - ageMs) / 1000));
    const v1 = crypto.createHmac('sha256', 'segredo').update(`id:${payment.id};request-id:r1;ts:${ts};`).digest('hex');
    return call(webhook, { headers: { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': 'r1' }, body: { id: 999, type: 'payment', data: { id: String(payment.id) } }, ...over });
  };
  const credits = async () => (await db('users', 'comprador').get()).data().credits;

  it('credita uma única vez, mesmo com aviso repetido horas depois', async () => {
    expect((await notify()).json.credited).toBe(true);
    expect((await notify({}, 6 * 3600_000)).json.alreadyCredited).toBe(true);
    expect(await credits()).toBe(37);
  });
  it('aviso falso é recusado', async () => {
    expect((await notify({ headers: { 'x-signature': 'ts=1,v1=aa', 'x-request-id': 'r1' } })).code).toBe(401);
    expect(await credits()).toBe(7);
  });
  it('se o Mercado Pago estiver fora, pede para avisar de novo', async () => {
    apiStatus = 500;
    expect((await notify()).code).toBe(503);
  });
  it('aviso que não é de pagamento é ignorado, sem erro', async () => {
    expect((await call(webhook, { query: { topic: 'merchant_order', id: '5' } })).json.reason).toBe('not_a_payment');
  });
  it('sem aviso nenhum, a volta para o site confere e libera', async () => {
    const r = await call(createPayment, { headers: as('comprador'), body: { action: 'check_order', orderId } });
    expect(r.json).toMatchObject({ credited: true, credits: 30, newCreditsBalance: 37 });
    await call(createPayment, { headers: as('comprador'), body: { action: 'check_order', orderId } });
    expect(await credits()).toBe(37);
  });
  it('valor diferente ou pedido de outra pessoa não credita', async () => {
    payment.transaction_amount = 1;
    expect((await call(createPayment, { headers: as('comprador'), body: { action: 'check_order', orderId } })).json.credited).toBe(false);
    expect((await call(createPayment, { headers: as('outro'), body: { action: 'check_order', orderId } })).code).toBe(404);
    expect(await credits()).toBe(7);
  });
  it('recusado aparece como recusado', async () => {
    payment.status = 'rejected';
    expect((await call(createPayment, { headers: as('comprador'), body: { action: 'check_order', orderId } })).json).toMatchObject({ credited: false, providerStatus: 'rejected' });
  });
  it('jogo com o Cigano também é conferido sem depender do aviso', async () => {
    const id = `esp_${crypto.randomUUID().replace(/-/g, '')}`;
    await db('special_orders', id).set({ orderId: id, uid: 'comprador', planId: 'tarot-reino-encantado', expectedAmount: 290, status: 'pending' });
    const { getSpecialPlan, TAROT_PLAN } = await import('../serverlib/specialPlans.js');
    await db('special_orders', id).set({ orderId: id, uid: 'comprador', planId: TAROT_PLAN.id, expectedAmount: getSpecialPlan(TAROT_PLAN.id)!.price, status: 'pending' });
    payment.external_reference = id;
    payment.transaction_amount = TAROT_PLAN.price;
    expect((await call(specialOrder, { method: 'GET', query: { id } })).json.data.paid).toBe(true);
  });
  it('na produção nunca manda o cliente para localhost', () => {
    vi.stubEnv('PUBLIC_SITE_URL', '');
    vi.stubEnv('APP_BASE_URL', '');
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(siteUrl()).toBe('https://z-pelintra-carioca.vercel.app');
    vi.stubEnv('PUBLIC_SITE_URL', 'https://meusite.com/');
    expect(siteUrl()).toBe('https://meusite.com');
  });
});

describe('Consulta que caiu no meio', () => {
  it('devolve os créditos uma vez só e libera', async () => {
    await db('users', 'travado').set(person('travado'));
    await debitCredits({ uid: 'travado', amount: 5, type: 'reading', description: 'x', idempotencyKey: 'kt' });
    const op = db('oracle_operations', 'travado_kt');
    await op.set({ status: 'processing', updatedAt: new Date().toISOString() });
    expect(await recoverStuckOperation('travado', 'kt')).toBe(false); // ainda pode estar rodando
    await op.set({ status: 'processing', updatedAt: new Date(Date.now() - 120_000).toISOString() });
    expect(await recoverStuckOperation('travado', 'kt')).toBe(true);
    expect(await recoverStuckOperation('travado', 'kt')).toBe(false);
    expect((await db('users', 'travado').get()).data().credits).toBe(7);
  });
});

describe('Conta e cadastro', () => {
  it('login sem ficha ganha uma, sem créditos e sem virar admin', async () => {
    const r = await call(account, { headers: as('novato'), query: { action: 'ensure_profile' }, body: { role: 'admin', credits: 999 } });
    expect(r.json.profile).toMatchObject({ uid: 'novato', credits: 0, birthDate: '', role: 'user' });
    await db('users', 'novato').update({ credits: 12 });
    expect((await call(account, { headers: as('novato'), query: { action: 'ensure_profile' } })).json.profile.credits).toBe(12);
    expect((await call(account, { query: { action: 'ensure_profile' } })).code).toBe(401);
  });
  it('diário salva e apaga, e ninguém apaga o do outro', async () => {
    await db('users', 'd1').set(person('d1'));
    await db('users', 'd2').set(person('d2'));
    const add = await call(account, { headers: as('d1'), query: { action: 'diary_add' }, body: { title: 'Sonho', content: 'Lapa', category: 'sonho', userId: 'd2' } });
    expect(add.json.entry).toMatchObject({ userId: 'd1', title: 'Sonho' });
    const id = add.json.entry.id;
    expect((await call(account, { headers: as('d2'), query: { action: 'diary_delete' }, body: { id } })).code).toBe(404);
    expect((await call(account, { headers: as('d1'), query: { action: 'diary_delete' }, body: { id } })).json.deleted).toBe(true);
    expect((await call(account, { headers: as('d1'), query: { action: 'diary_add' }, body: { title: '', content: 'x', category: 'sonho' } })).code).toBe(400);
  });
  it('se a ficha não gravar, o login é desfeito para a pessoa poder tentar de novo', async () => {
    const removed: string[] = [];
    (adminAuth as any).deleteUser = async (uid: string) => { removed.push(uid); };
    const spy = vi.spyOn(firestore, 'runTransaction').mockRejectedValueOnce(new Error('queda'));
    const body = { fullName: 'Bia Lima', email: `b${Date.now()}@x.com`, birthDate: '1990-01-01', password: '12345678' };
    expect((await call(register, { body })).code).toBe(500);
    expect(removed).toHaveLength(1);
    spy.mockRestore();
    delete (adminAuth as any).deleteUser;
    expect((await call(register, { body: { ...body, birthDate: '2090-01-01' } })).code).toBe(400);
  });
});

describe('Painel administrativo', () => {
  const chefe = as('admin_chefe');
  beforeEach(async () => { await db('users', 'admin_chefe').set(person('admin_chefe', { role: 'admin' })); });

  it('mostra todos os usuários, do mais novo para o mais antigo', async () => {
    for (let i = 0; i < 60; i++) await db('users', `u${i}`).set(person(`u${i}`, { createdAt: `2027-01-01T00:00:${String(i).padStart(2, '0')}Z` }));
    const { json } = await call(admin, { method: 'GET', headers: chefe, query: { action: 'list_users' } });
    expect(json.users.length).toBeGreaterThan(60);
    expect(json.users[0].uid).toBe('u59');
  });
  it('lista pedidos e o livro-razão com o nome do cliente', async () => {
    await db('users', 'cli').set(person('cli', { fullName: 'Carla' }));
    await db('special_orders', 'esp_1').set({ orderId: 'esp_1', uid: 'cli', expectedAmount: 290, status: 'pending', createdAt: '2099-01-01' });
    await db('credit_ledger', 'l1').set({ id: 'l1', uid: 'cli', amount: 5, timestamp: '2099-01-01' });
    expect((await call(admin, { method: 'GET', headers: chefe, query: { action: 'list_orders' } })).json.orders[0]).toMatchObject({ userName: 'Carla', kind: 'especial' });
    expect((await call(admin, { method: 'GET', headers: chefe, query: { action: 'list_ledger' } })).json.entries[0].userName).toBe('Carla');
  });
  it('ajuste registra o que mudou de verdade; não bloqueia a si mesmo; cliente não entra', async () => {
    await db('users', 'aj').set(person('aj'));
    const r = await call(admin, { headers: chefe, query: { action: 'update_credits' }, body: { targetUid: 'aj', creditsDelta: -50, reason: 'teste' } });
    expect(r.json.newBalance).toBe(0);
    const rows = (await firestore.collection('credit_ledger').where('uid', '==', 'aj').get()).docs.map((d: any) => d.data());
    expect(rows[0].amount).toBe(-7);
    expect((await call(admin, { headers: chefe, query: { action: 'block_user' }, body: { targetUid: 'admin_chefe', isBlocked: true, reason: 'ops' } })).code).toBe(400);
    expect((await call(admin, { headers: as('aj'), query: { action: 'list_orders' } })).code).toBe(403);
  });
});

describe('Texto das respostas', () => {
  it('negrito, lista e título aparecem sem asteriscos nem HTML', () => {
    const blocks = parseReading('### A Lua\nO odù **Òdí Méjì** fala.\n- **Ire**: sorte\n* outro\n---\n<script>alert(1)</script><p>Fim</p>');
    expect(blocks.map((b) => b.kind)).toEqual(['heading', 'paragraph', 'item', 'item', 'paragraph']);
    expect(blocks[1].parts).toEqual([{ text: 'O odù ' }, { text: 'Òdí Méjì', style: 'bold' }, { text: ' fala.' }]);
    expect(JSON.stringify(blocks)).not.toMatch(/\*|alert|</);
  });
  it('parágrafo com emoji no meio não vira título, e o PDF escapa o texto', () => {
    expect(parseReading('A carta acende o fogo 🔥 no seu caminho hoje.')[0].kind).toBe('paragraph');
    expect(readingToPrintHtml('Oi & **tchau** 2 < 3\n\nOutro')).toBe('<p>Oi &amp; <strong>tchau</strong> 2 &lt; 3</p>\n<p>Outro</p>');
    expect(formatBirthDate('1983-02-02')).toBe('02/02/1983');
  });
});

describe('Entender a pergunta', () => {
  it('compara palavra inteira, não pedaço', () => {
    expect(mentions('a paixão dele', 'pai')).toBe(false);
    expect(mentions('quem é Exu?', 'ex')).toBe(false);
    expect(mentions('meus negócios', 'negócio')).toBe(true);
    expect(classifyIntent('Essa paixão tem futuro?').isRomantic).toBe(true);
    expect(classifyIntent('Qual Exu me chama?').isRomantic).toBe(false);
    expect(classifyIntent('meu relacionamento vai dar certo?').primaryCategory).toBe('relacionamento');
  });
  it('dúvida sobre o site é grátis; pergunta de vida é consulta', () => {
    for (const m of ['quanto custa?', 'quero comprar créditos', 'como funciona o site?', 'preciso de suporte']) expect(classifyChatMessageType(m)).toBe('SUPPORT');
    for (const m of ['como funciona a cabeça dele comigo?', 'não suporte mais, o que faço?', 'qual o preço da traição?']) expect(classifyChatMessageType(m)).toBe('ORACLE_QUESTION');
  });
});

describe('Céu do nascimento', () => {
  it('no dia da virada, o signo segue o Sol de verdade', () => {
    // Equinócio de 2024: 20/3 às 00:06 em Brasília. A tabela fixa dava Peixes.
    expect(calculateAstrology('2024-03-20', '12:00').sunSign).toBe('Áries');
    expect(calculateAstrology('2024-03-19', '12:00').sunSign).toBe('Peixes');
    expect(calculateAstrology('1983-02-02').sunSign).toBe('Aquário');
  });
  it('fase da Lua e hora planetária', () => {
    expect(calculateAstrology('2025-01-13', '19:00').lunarPhase).toBe('Lua Cheia');
    expect(calculateAstrology('2024-04-08', '15:00').lunarPhase).toBe('Lua Nova');
    // Domingo: 6h Sol, 7h Vênus. Às 5h ainda é a última hora do sábado.
    expect(['06:00', '07:00', '05:00'].map((h) => calculateAstrology('2026-12-20', h).planetaryHourRuler)).toEqual(['Sol', 'Vênus', 'Marte']);
  });
  it('meia-noite e domingo à noite no fuso da pessoa', () => {
    expect(getTemporalContext('America/Sao_Paulo', new Date('2026-12-21T03:05:00Z')).userFormattedTime).toBe('00:05');
    expect(getTemporalContext('America/Sao_Paulo', new Date('2026-12-21T01:00:00Z')).temporalExpressions.inicioSemana).toBe('14/12/2026');
  });
});
