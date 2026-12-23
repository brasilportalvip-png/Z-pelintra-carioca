import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as cloud from '../serverlib/services/ragCloud.js';
import { getFalange, mentionedFalange, offeringRows, readRow, rowHash } from '../serverlib/services/falangeService.js';
import { ROW_ORDER } from '../serverlib/data/falangeOrdem.js';
import { FALANGE, findFalange, plainName } from '../src/data/falange.js';
import { MAJOR_POMBO_GIRAS } from '../src/data/pomboGiras.js';
import { personalidadeZePelintraSuprema } from '../src/oraculos/zePelintraPersona.js';
import { fakeFirestore } from './helpers/fakeFirestore.js';
import * as gemini from '../serverlib/services/geminiService.js';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import chat from '../api/chat.js';
import rag from '../api/rag.js';

// Livro de mentira, com a mesma forma do livro da casa.
const LIVRO = `[Página 1]
# Os assentamentos de Exu e de Pombagira

## A base comum

Quase todos levam a mesma base: BASE-COMUM de argila e alguidar.

## Os Exus

Exu — O que leva além da base | Matança

Exu Malandro — GORRO-DO-MALANDRO e fava de Exu | MATANCA-DO-MALANDRO

## As Pombagiras

Todas as Pombagiras levam JOIAS-DE-TODAS e bebidas doces.

Pombagira Baronesa — SETE-ROSAS e canela | TRES-GALINHAS

[Página 2]
# Os pontos cantados de Exu, Pombagira e do povo cigano

## Os pontos dos Exus

Tiriri (Tiriri Lanã) — PONTO-DO-TIRIRI bate a meia-noite

## Os pontos de Zé Pelintra

Ponto — O que canta

Na estrada — PONTO-DO-ZE chorando na estrada

[Página 3]
# Èṣù Sìgìdì, a carranca de Exu e as 81 oferendas

## As 81 oferendas

Salvo outra indicação, REGRA-DAS-OFERENDAS vai num alguidar.

Nº — Para quem | A oferenda | Onde entregar

34 — Tiriri | FAROFA-DO-TIRIRI com dendê | ENCRUZILHADA-DO-TIRIRI

48 — Zé Pelintra | FAROFA-DO-ZE em forma de montanha | PORTA-DO-BAR com pinga
`;

const call = async (query: Record<string, string>) => {
  const out: any = { status: 200 };
  const res: any = { setHeader: () => res, status: (s: number) => ((out.status = s), res), json: (b: any) => ((out.body = b), res) };
  await rag({ method: 'GET', query, headers: {} } as any, res);
  return out;
};

beforeEach(() => cloud.__useCloudForTests(fakeFirestore()));
afterEach(() => {
  vi.restoreAllMocks();
  cloud.__useCloudForTests(null);
});
const enviarLivro = () => cloud.cloudIngest([{ title: 'Zé Pelintra Carioca — Parte III — Exu e Pombagira', author: 'Flavio', tradition: 'Umbanda', content: LIVRO }]);

describe('Falange: só quem está no livro', () => {
  it('Zé Pelintra vem primeiro, sem nome repetido nem nome sorteado', () => {
    expect(FALANGE[0].name).toBe('Zé Pelintra');
    expect(new Set(FALANGE.map((e) => plainName(e.name))).size).toBe(FALANGE.length);
    for (const inventado of ['Sereia Navalha', 'Estrela do Cruzeiro', 'Sra. Quitéria']) expect(findFalange(inventado)).toBeUndefined();
  });

  it('as 81 oferendas têm dono, sem número repetido', () => {
    const usados = FALANGE.flatMap((e) => [e.offering, e.secondOffering]).filter((n): n is number => Boolean(n));
    expect(usados.sort((a, b) => a - b)).toEqual(Array.from({ length: 81 }, (_, i) => i + 1));
  });

  it('as oito que já tinham texto da casa continuam na lista', () => {
    expect(MAJOR_POMBO_GIRAS).toHaveLength(8);
    for (const pg of MAJOR_POMBO_GIRAS) expect(findFalange(pg.name)).toBeDefined();
  });

  it('as entidades de amor trazem as amarrações e os banhos do livro', () => {
    const trabalhos = (n: string) => (findFalange(n)?.works || []).join(' | ');
    for (const n of ['Maria Padilha das Almas', 'Pombo Gira Cigana', 'Pombo Gira das Sete Saias', 'Rosa Vermelha', 'Pombagira do Amor']) expect(trabalhos(n), n).toMatch(/amarração/i);
    for (const n of ['Zé Pelintra', 'Tranca-Rua', 'Veludo']) expect(trabalhos(n), n).toMatch(/dominação/i);
  });

  it('mostra o que o livro diz e deixa em branco o que ele não diz', async () => {
    await enviarLivro();
    const livro = (await getFalange())!;
    const ficha = (n: string) => livro.profiles.find((p) => p.name === n)!;
    expect(ficha('Zé Pelintra')).toMatchObject({ offering: 'FAROFA-DO-ZE em forma de montanha', place: 'PORTA-DO-BAR com pinga', points: ['Na estrada: PONTO-DO-ZE chorando na estrada'] });
    expect(ficha('Tiriri')).toMatchObject({ offering: 'FAROFA-DO-TIRIRI com dendê', place: 'ENCRUZILHADA-DO-TIRIRI', points: ['PONTO-DO-TIRIRI bate a meia-noite'] });
    expect(ficha('Exu Malandro')).toEqual({ name: 'Exu Malandro', seat: 'GORRO-DO-MALANDRO e fava de Exu', slaughter: 'MATANCA-DO-MALANDRO' });
    expect(ficha('Pombagira Baronesa')).toMatchObject({ seat: 'SETE-ROSAS e canela', slaughter: 'TRES-GALINHAS' });
    expect(ficha('Marabô')).toEqual({ name: 'Marabô' });
    expect(livro.offeringRule).toContain('REGRA-DAS-OFERENDAS');
    expect(livro.seatBase).toContain('BASE-COMUM');
    expect(livro.pombagiraSeat).toContain('JOIAS-DE-TODAS');
  });

  it('a página recebe pela API; sem o livro, avisa', async () => {
    expect((await call({ action: 'falange' })).status).toBe(404);
    await enviarLivro();
    const r = await call({ action: 'falange' });
    expect(r.status).toBe(200);
    expect(r.body.profiles).toHaveLength(FALANGE.length);
  });
});

describe('Linhas que o PDF embaralhou', () => {
  it('põe as palavras no lugar e devolve o hífen; se a linha mudou, não mexe', () => {
    const linha = offeringRows('99 — Fulano | farofa de rua escura dendê com | pimentabiquinho com vela').get('99')!;
    ROW_ORDER.teste = [rowHash(linha), [[[3, 2], [7, 2], '9-7'], [[5, 2], [10, 2]]]];
    try {
      expect(readRow('teste', linha)).toEqual(['farofa de dendê com pimenta-biquinho', 'rua escura com vela']);
      expect(readRow('teste', '99 — Fulano | outra farofa | outro lugar')).toEqual(['Fulano', 'outra farofa', 'outro lugar']);
    } finally {
      delete ROW_ORDER.teste;
    }
  });
});

describe('A entidade fala com a própria voz', () => {
  it('Pombagira não se apresenta como malandro da Lapa', () => {
    expect(personalidadeZePelintraSuprema('Maria Padilha')).not.toContain('inspirada na tradição popular do malandro carioca');
    expect(personalidadeZePelintraSuprema('Zé Pelintra Carioca das Almas')).toContain('inspirada na tradição popular do malandro carioca da Lapa');
  });

  it('o conselho usa a ficha do livro e não sorteia carta', async () => {
    await enviarLivro();
    await firestore.collection('users').doc('falange').set({ uid: 'falange', fullName: 'Ana Souza', birthDate: '1990-05-15', birthTime: null, credits: 20, role: 'user' });
    let pedido: any;
    vi.spyOn(gemini, 'executeGeminiWithFallback').mockImplementation(async (p: any) => {
      pedido = p;
      return { text: 'Conselho.', modelUsed: 'teste', attempts: 1, fallbackLevel: 0, latencyMs: 1, isFallback: false };
    });
    const conselho = async (pomboGiraName: string) => {
      let json: any;
      const res: any = { setHeader() {}, status() { return this; }, json(b: any) { json = b; return this; } };
      const message = 'Diga quem você é, como o livro ensina, e me dê um conselho para o meu momento de vida.';
      await chat({ method: 'POST', query: {}, body: { message, pomboGiraName, idempotencyKey: `f${Math.random()}` }, socket: {}, headers: { authorization: 'Bearer test_token_falange' } } as any, res);
      return json;
    };
    const r = await conselho('Tiriri');
    expect(r).toMatchObject({ creditsCost: 5, newCreditsBalance: 15 });
    expect(r.cardRevealed).toBeUndefined();
    expect(pedido.rawOracleResult).toBeUndefined();
    expect(pedido.systemInstruction).toContain('Quem dá este conselho é Tiriri');
    expect(pedido.systemInstruction).toContain('PONTO-DO-TIRIRI');
    expect(pedido.systemInstruction).not.toContain('FAROFA-DO-ZE');
    // Sem linha no livro de teste, ainda vale o texto que a casa já tinha.
    await conselho('Pombo Gira Rosa Caveira');
    expect(pedido.systemInstruction).toContain('João Caveira');
  });

  it.each([
    ['qual a oferenda para Exu Veludo?', 'Veludo'],
    ['quem é a pombagira Maria Padilha das Almas', 'Maria Padilha das Almas'],
    ['como agradar tranca-rua', 'Tranca-Rua'],
    ['Seu Zé Pelintra, vou arrumar emprego?', undefined],
    ['e a rosa vermelha que ganhei?', undefined],
    ['vou casar?', undefined],
  ])('no chat: %s', (pergunta, nome) => {
    expect(mentionedFalange(pergunta)?.name).toBe(nome);
  });
});
