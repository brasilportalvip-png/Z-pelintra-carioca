import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import chat from '../api/chat.js';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import { eboPeloNumero, ebosPedidos } from '../serverlib/services/bookSubjects.js';
import * as gemini from '../serverlib/services/geminiService.js';
import { isOtherOdu } from '../serverlib/services/bookContextService.js';
import { drawForChat, namedOdu, requestedOracle } from '../src/oraculos/chatOracle.js';
import { personalidadeZePelintraSuprema } from '../src/oraculos/zePelintraPersona.js';

const natal = { fullName: 'Ana Souza', birthDate: '1990-05-15', birthTime: null, timezone: 'America/Sao_Paulo' };

describe('O chat faz o jogo que a pessoa pediu', () => {
  it.each([
    ['O que este odù diz para mim? Fale do ire, do osogbo, do ebó e conte um itan dele', 'ifa_256'],
    ['Como estão meus caminhos no trabalho e no dinheiro? O que os odùs que caíram avisam e qual ebó o livro ensina?', 'buzios_completo'],
    ['joga búzios para mim', 'buzios_completo'],
    ['tira uma carta do baralho cigano', 'baralho_cigano'],
    ['qual meu anjo da guarda?', 'anjos_72'],
    ['qual daimon fala comigo', 'daimons_72'],
    ['como está a lua hoje', 'lua_ceu'],
    ['faz minha numerologia', 'numerology'],
    ['joga o tarot sobre odù', 'tarot'],
    ['ele vai voltar para mim?', 'tarot'],
    ['meu anjo, vou ser feliz no amor?', 'tarot'],
    ['meus dados do cadastro mudaram, vou conseguir emprego?', 'tarot'],
    ['meu namorado cigano vai casar comigo?', 'tarot'],
  ])('%s', (message, type) => {
    expect(requestedOracle(message)).toBe(type);
    expect(Object.keys(drawForChat(message, natal, 'America/Sao_Paulo').raw).length).toBeGreaterThan(0);
  });

  it('reconhece o odù citado pelo nome, com ou sem acento', () => {
    // Pelo número: búzios abertos numeram o jogo e os ebós; "de ifá" usa a ordem de chegada.
    for (const q of ['odu 7 o que diz e ebos para positivo', 'me fala do odu número 7', 'sete búzios abertos, o que quer dizer?']) {
      expect(namedOdu(q)?.raw.buzios?.openCount, q).toBe(7);
      expect(namedOdu(q)?.contagem, q).toContain('na ordem de chegada de Ifá, o 7º é');
    }
    expect(namedOdu('odu 7 de ifá')?.name).toBe('Ọ̀bàrà Méjì');
    expect(namedOdu('me fala de um odu')).toBeUndefined();
    expect(namedOdu('o que Èjì Ogbè diz da saúde?')?.name).toBe('Èjì Ogbè');
    expect(namedOdu('fala de oyeku irosun')?.name).toBe('Ọ̀yẹ̀kú Ìrosùn');
    expect(namedOdu('o que é Obará nos búzios?')?.raw.buzios?.openCount).toBe(6);
    expect(namedOdu('fala do odù Ogbè')?.name).toBe('Èjì Ogbè');
    for (const outra of ['o que este odù diz?', 'oxe, o que é isso?', 'ele fala de mim?', 'joga búzios']) expect(namedOdu(outra)).toBeUndefined();
  });

  it('o capítulo de outro odù não entra na pergunta', () => {
    expect(isOtherOdu({ chapter: 'Òdí Méjì (Odi Meji)' }, ['Ọ̀yẹ̀kú Ìrosùn'])).toBe(true);
    expect(isOtherOdu({ chapter: '4. O que Ọ̀yẹ̀kú Ìrosùn diz na consulta' }, ['Ọ̀yẹ̀kú Ìrosùn'])).toBe(false);
    expect(isOtherOdu({ chapter: 'Os ebós de Exu' }, ['Ọ̀yẹ̀kú Ìrosùn'])).toBe(false);
  });

  it('não troca o ebó por conselho genérico', () => {
    expect(personalidadeZePelintraSuprema()).toContain('Não troque o ebó por conselho genérico');
  });

  describe('na rota de verdade', () => {
    let prompt = '';
    let raw: any;
    const ask = async (message: string, key: string, history: any[] = []) => {
      let json: any;
      const res: any = { setHeader() {}, status() { return this; }, json(b: any) { json = b; return this; } };
      await chat({ method: 'POST', query: {}, body: { message, history, idempotencyKey: key }, socket: {}, headers: { authorization: 'Bearer test_token_jogos' } } as any, res);
      return json;
    };
    beforeEach(async () => {
      await firestore.collection('users').doc('jogos').set({ uid: 'jogos', ...natal, credits: 50, role: 'user' });
      vi.spyOn(gemini, 'executeGeminiWithFallback').mockImplementation(async (p: any) => {
        prompt = p.systemInstruction; raw = p.rawOracleResult;
        return { text: 'Leitura.', modelUsed: 'teste', attempts: 1, fallbackLevel: 0, latencyMs: 1, isFallback: false };
      });
    });
    it('"qual meu odù verdadeiro" joga as oito mãos uma vez e guarda na conta', async () => {
      const a = await ask('qual meu odu verdadeiro e qual ebo fazer', 'odu_vida_1');
      const nome = /O ỌMỌ ODÙ DELA É (.+?)\. Não/.exec(prompt)?.[1];
      expect(nome).toBeTruthy();
      expect(raw.ifa.name).toBe(nome);
      expect(a.cardRevealed).toBe(nome);
      // Também no meio de uma conversa já começada.
      await ask('qual é o meu odù de nascimento?', 'odu_vida_2', [{ role: 'user', text: 'oi' }, { role: 'model', text: 'Salve!' }]);
      expect(/O ỌMỌ ODÙ DELA É (.+?)\. Não/.exec(prompt)?.[1]).toBe(nome);
      expect(prompt).toContain('está guardado na conta dela');
    });
    afterEach(() => vi.restoreAllMocks());

    it('odù pedido, odù jogado e mostrado', async () => {
      const r = await ask('O que este odù diz para mim?', `j${Math.random()}`);
      expect(raw.ifa.name).toBeTruthy();
      expect(raw.tarotSpread).toBeUndefined();
      expect(r.cardRevealed).toBe(raw.ifa.name);
      expect(r.creditsCost).toBe(5);
    });
    it('odù citado é explicado sem sortear outro', async () => {
      await ask('O que Òdí Méjì fala sobre dinheiro?', `j${Math.random()}`);
      expect(raw).toBeUndefined();
      expect(prompt).toContain('Nenhum jogo foi feito');
    });
    it('ebó pedido pelo número não abre jogo', async () => {
      for (const h of [[], [{ role: 'model', text: 'Ebó 268: atrair prosperidade.' }]]) {
        await ask('ebó 268 passo a passo', `j${Math.random()}`, h);
        expect(raw).toBeUndefined();
        expect(prompt).toContain('268 (odù Odi Meji)');
      }
    });
    it('pediu os ebós do odù: a lista sai inteira', async () => {
      const r = await ask('me fala do odu odi e seu ebo', `j${Math.random()}`);
      expect(raw).toBeUndefined();
      for (let n = 245; n <= 281; n++) expect(r.reply).toContain(`Ebó ${n}`);
      expect((await ask('o que Òdí fala sobre dinheiro?', `j${Math.random()}`)).reply).toBe('Leitura.');
    });
    it('continuar falando desse odù não faz jogo novo', async () => {
      const r = await ask('e qual o ebó desse odù?', `j${Math.random()}`, [{ role: 'model', text: 'Saiu Òdí Méjì.' }]);
      expect(r.messageType).toBe('ORACLE_FOLLOWUP');
      expect(raw).toBeUndefined();
    });
  });
});

describe('Ebó pelo número do livro', () => {
  it('abre aquele ebó', () => {
    expect(ebosPedidos('ebó 268')).toEqual([268]);
    expect(ebosPedidos('me ensina os ebós 256, 268 e 271')).toEqual([256, 268, 271]);
    for (const q of ['e o 268?', '268', 'me ensina o 268']) expect(ebosPedidos(q)).toEqual([268]);
    for (const q of ['tenho 268 reais, compro?', 'nasci em 78, e agora?']) expect(ebosPedidos(q)).toEqual([]);
    expect(ebosPedidos('como faz o ebó número 280 passo a passo?')).toEqual([280]);
    for (const q of ['ebó de 7 dias', 'ebó 7 velas', 'ebó com 2 pombos', 'ebó 700', 'qual ebó para dinheiro?']) expect(ebosPedidos(q)).toEqual([]);
    for (const [n, odu] of [[2, 1], [45, 2], [77, 2], [78, 3], [281, 7], [282, 8], [666, 16]]) {
      const s = eboPeloNumero(n).wholeSection!;
      expect(s.chapter.test(`${odu}º Odu: x`)).toBe(true);
      expect(s.keep!.test(`Nº — Para quê | O que se faz\n${n} — sorte | um galo`)).toBe(true);
      expect(!s.keep!.test(`${n}0 — sorte | um galo\n1${n} — outra`)).toBe(true);
    }
    expect(eboPeloNumero(1).wholeSection!.start.test('Ebó 1: para adquirir sabedoria')).toBe(true);
  });
});
