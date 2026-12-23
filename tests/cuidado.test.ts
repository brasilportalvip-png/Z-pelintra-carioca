import { describe, expect, it } from 'vitest';
import chat from '../api/chat.js';
import reading from '../api/reading.js';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import { isCrisisMessage, isSensitivePassage } from '../serverlib/services/careService.js';

async function call(handler: any, uid: string, body: object) {
  let code = 0;
  let json: any;
  const res: any = { setHeader() {}, status(c: number) { code = c; return this; }, json(b: any) { json = b; return this; } };
  await handler({ method: 'POST', query: {}, body, socket: {}, headers: { authorization: `Bearer test_token_${uid}` } }, res);
  return { code, json };
}

describe('Cuidado com quem está em sofrimento', () => {
  it.each(['quero morrer', 'Não aguento mais viver', 'penso em me matar', 'vou acabar com a minha vida', 'pensando em suicídio'])(
    'reconhece: %s', (m) => expect(isCrisisMessage(m)).toBe(true));
  it.each(['minha vida', 'quero morrer de rir', 'medo de perder meu emprego', 'quero mudar a minha vida', 'meu pai vai morrer?', ''])(
    'não confunde: %s', (m) => expect(isCrisisMessage(m)).toBe(false));

  it('chat e leitura acolhem sem cobrar', async () => {
    await firestore.collection('users').doc('cuidado').set({ uid: 'cuidado', fullName: 'Ana', birthDate: '1990-05-15', credits: 7, role: 'user' });
    const c = await call(chat, 'cuidado', { message: 'não quero mais viver', history: [], idempotencyKey: 'k1' });
    expect(c.code).toBe(200);
    expect(c.json.creditsCost).toBe(0);
    expect(c.json.reply).toContain('188');
    const r = await call(reading, 'cuidado', { type: 'tarot', question: 'quero morrer', idempotencyKey: 'k2' });
    expect(r.json.error).toContain('188');
    expect((await firestore.collection('users').doc('cuidado').get()).data().credits).toBe(7);
  });

  it('filtra trechos sobre suicídio, mas não o resto', () => {
    expect(isSensitivePassage({ chapter: 'Os suicidas (continuação)', section: 'x', excerpt: 'y' })).toBe(true);
    expect(isSensitivePassage({ chapter: 'As cores', section: 'Zé Pelintra', excerpt: 'gravata vermelha' })).toBe(false);
  });
});
