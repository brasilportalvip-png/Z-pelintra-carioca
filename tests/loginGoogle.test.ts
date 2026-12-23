import { describe, expect, it } from 'vitest';
import handler from '../api/account.js';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import { assembleSpiritualAIContext } from '../serverlib/services/spiritualProfileService.js';

async function criarContaGoogle(uid: string, extra: object = {}) {
  await firestore.collection('users').doc(uid).set({
    uid, fullName: 'Ana', email: `${uid}@gmail.com`, phone: '', birthDate: '', birthTime: null,
    credits: 0, isBlocked: false, role: 'user', ...extra,
  });
}
const ler = async (uid: string) => (await firestore.collection('users').doc(uid).get()).data();

async function completar(uid: string, body: object, token = true) {
  let code = 0;
  let json: any;
  const res: any = { setHeader() {}, status(c: number) { code = c; return this; }, json(b: any) { json = b; return this; } };
  await handler({
    method: 'POST', query: { action: 'complete_profile' }, body, socket: {},
    headers: token ? { authorization: `Bearer test_token_${uid}` } : {},
  } as any, res);
  return { code, json };
}
const DADOS = { fullName: 'Ana Maria Souza', birthDate: '1990-05-15', birthTime: '' };

describe('Login com Google — completar cadastro', () => {
  it('salva os dados, dá 7 créditos e a consulta passa a funcionar', async () => {
    await criarContaGoogle('g_novo');
    await expect(assembleSpiritualAIContext({ user: await ler('g_novo'), question: 'Meus caminhos?' } as any)).rejects.toThrow();

    const r = await completar('g_novo', DADOS);
    expect(r.code).toBe(200);
    expect(r.json.profile).toEqual({ fullName: 'Ana Maria Souza', birthDate: '1990-05-15', birthTime: null, credits: 7 });
    expect(await ler('g_novo')).toMatchObject({ birthDate: '1990-05-15', credits: 7, role: 'user' });
    const ledger = await firestore.collection('credit_ledger').where('uid', '==', 'g_novo').get();
    expect(ledger.docs).toHaveLength(1);

    await expect(assembleSpiritualAIContext({ user: await ler('g_novo'), question: 'Meus caminhos?' } as any)).resolves.toBeTruthy();
  });

  it('não dá créditos duas vezes nem deixa trocar os dados depois', async () => {
    await criarContaGoogle('g_duas');
    await completar('g_duas', DADOS);
    expect((await completar('g_duas', { ...DADOS, birthDate: '1980-01-01' })).code).toBe(409);
    expect(await ler('g_duas')).toMatchObject({ birthDate: '1990-05-15', credits: 7 });

    await firestore.collection('users').doc('g_duas').update({ birthDate: '' });
    expect((await completar('g_duas', DADOS)).json.profile.credits).toBe(7);
  });

  it('soma aos créditos já comprados', async () => {
    await criarContaGoogle('g_comprou', { credits: 30 });
    expect((await completar('g_comprou', DADOS)).json.profile.credits).toBe(37);
  });

  it('ignora tentativa de definir créditos ou virar administrador', async () => {
    await criarContaGoogle('g_esperto');
    await completar('g_esperto', { ...DADOS, credits: 9999, role: 'admin' });
    expect(await ler('g_esperto')).toMatchObject({ credits: 7, role: 'user' });
  });

  it.each(['', '2026-02-31', '2099-01-01', 'abc'])('recusa data inválida: "%s"', async (birthDate) => {
    await criarContaGoogle('g_data');
    expect((await completar('g_data', { ...DADOS, birthDate })).code).toBe(400);
    expect(await ler('g_data')).toMatchObject({ birthDate: '', credits: 0 });
  });

  it('exige login', async () => {
    expect((await completar('g_sem', DADOS, false)).code).toBe(401);
  });
});
