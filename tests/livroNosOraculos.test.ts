import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as cloud from '../serverlib/services/ragCloud.js';
import * as gemini from '../serverlib/services/geminiService.js';
import { getBookContext, oracleBookQuestions } from '../serverlib/services/bookContextService.js';
import { pickPassages } from '../serverlib/services/bookContextService.js';
import { personalidadeZePelintraSuprema } from '../src/oraculos/zePelintraPersona.js';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import { perguntasLivres } from '../serverlib/services/bookSubjects.js';
import { calculateNumerology } from '../src/oraculos/numerologyEngine.js';
import reading from '../api/reading.js';
import love from '../api/love-compatibility.js';
import chat from '../api/chat.js';
import { fakeFirestore } from './helpers/fakeFirestore.js';

const CARTAS = ['Copas', 'Paus', 'Espadas', 'Ouros'];
const LIVRO = [
  '[Página 10]\n# As 78 cartas\n',
  '## XVII — A Estrela\n\nEm resumo: ESTRELA-DO-TARO. Representa esperança e fé nas cartas do tarô.\n',
  '## V — O Papa\n\nEm resumo: PAPA-DO-TARO. Representa tradição nas cartas do tarô.\n',
  '## XII — O Enforcado\n\nEm resumo: ENFORCADO-DO-TARO. Representa pausa nas cartas do tarô.\n',
  '[Página 20]\n# Os milagres\n\n## A estrela dos magos\n\nUma estrela apareceu aos magos no Oriente, ESTRELA-ERRADA.\n',
  '[Página 30]\n# As 36 cartas\n\nNome | Sentido\n\n1 — O Cavaleiro | Reiter | notícia rápida e movimento\n\n7 — A Cobra | Schlange | COBRA-DO-CIGANO, pessoa ardilosa\n',
  '[Página 40]\n# O sentido de cada carta\n',
  ...CARTAS.map((n) => `## ${n}\n\n• Ás: AS-DE-${n} significa começo do assunto.\n\n• Dez: DEZ-DE-${n} significa conclusão do assunto.\n`),
  '[Página 50]\n# O sentido dos números\n\nNúmero — Palavras-chave | Luz | Sombra\n\n7 — SETE-CERTO sabedoria e análise | estudo | isolamento\n',
  '[Página 60]\n# As dez sefirot\n\n• Nº: 8 — Sefirá: Hod; HOD-CERTO Tradução: Glória; Arcanjo: Miguel\n',
  '[Página 70]\n# Os doze signos\n\n• Áries — ARIES-CERTO Elemento: Fogo; palavras-chave: iniciativa\n\n• Touro — TOURO-CERTO Elemento: Terra; palavras-chave: paciência\n',
  '[Página 80]\n# 6 — Obará (Obara)\n\n• Abertos: 6. OBARA-CERTO Orixás: Xangô. Fala de riqueza depois da humilhação.\n',
  '[Página 85]\n# O jogo de búzios (III): os odù de seis a nove\n\n## 6 — Ọ̀bàrà\n\n' + Array.from({ length: 4 }, (_, i) => `PARTE-${i + 1} do capítulo. ${'Palavra do odù sobre o caminho da pessoa. '.repeat(30)}`).join('\n\n') + '\n\n## 7 — Òdí\n\nOUTRO-ODU que não saiu no jogo de búzios.\n',
  '[Página 84]\n# O jogo de búzios (I): a abertura\n\n## Os ebós de odù\n\nO que vai em todo ebó de odù. TODO-EBO alguidar, pemba e morim.\n\n' + 'Fala da casa. '.repeat(110) + '\n\n• No ebó de odù não se canta cantiga nem reza: SEM-CANTIGA.\n\n' + 'Coisa da casa. '.repeat(110) + '\n\n• O ebó de odù só pode ser passado por gente de Ọya: QUEM-PASSA.\n\n' + 'Outro assunto da casa. '.repeat(70) + '\n\n6 Ọ̀bàrà — EBO-DO-OBARA uma abóbora moranga perfeita\n\n' + 'Mais um assunto da casa. '.repeat(70) + '\n\n7 Òdí — EBO-DE-ODI garrafa de cachaça\n',
  '[Página 90]\n# Os oráculos de dados\n\n• Os dados: DADOS-CERTO lançam-se três dados e cada soma tem um sentido.\n',
  '[Página 95]\n# I Ching\n\n## As três moedas\n\nJogam-se três moedas juntas, MOEDAS-CERTO, seis vezes, cara e coroa.\n',
].join('\n');

const contexto = (raw: any, pergunta = '') => getBookContext(oracleBookQuestions(raw, pergunta));

beforeEach(async () => {
  cloud.__useCloudForTests(fakeFirestore());
  await cloud.cloudIngest([{ title: 'Livro da Casa', author: 'Flavio', tradition: 'Umbanda', content: LIVRO }]);
  await cloud.cloudPrepare();
});
afterEach(() => {
  vi.restoreAllMocks();
  cloud.__useCloudForTests(null);
});

describe('Contas pelo livro', () => {
  it('lição cármica é o número que falta no nome', () => {
    expect(calculateNumerology('flavio roberto ortiz costa', '1983-02-02').karmicLessons).toEqual([7]);
    expect(calculateNumerology('ana lucia laurindo', '1985-02-24').karmicLessons).toEqual([2, 7, 8]);
  });
  it('numerologia leva a tabela inteira e a cabala leva a oração ao anjo', () => {
    const q = (raw: any) => oracleBookQuestions(raw, '').filter((x) => x.wholeSection).map((x) => x.wholeSection!.chapter);
    expect(q({ numerology: { lifePathNumber: 7 } }).some((c) => c.test('O sentido dos números'))).toBe(true);
    expect(q({ cabala: { sephirahName: 'Hod', guardianAngel: { number: 1, name: 'Vehuiah' } } }).some((c) => c.test('Mais orações de proteção'))).toBe(true);
  });
  it('ritual só o que está no livro', () => {
    expect(personalidadeZePelintraSuprema()).toContain('nunca um ritual criado por você');
  });
});

describe('Todos os oráculos consultam o livro', () => {
  it.each([
    ['tarot', { tarotSpread: [{ card: { name: 'A Estrela' } }] }, 'ESTRELA-DO-TARO'],
    ['tarot com outro nome', { tarotSpread: [{ card: { name: 'O Hierofante' } }] }, 'PAPA-DO-TARO'],
    ['tarot O Enforcado', { tarotSpread: [{ card: { name: 'O Enforcado' } }] }, 'ENFORCADO-DO-TARO'],
    ['baralho cigano', { baralhoCigano: { cards: [{ card: { name: 'A Serpente' } }] } }, 'COBRA-DO-CIGANO'],
    ['baralho comum: Ás', { baralhoTradicional: { cards: [{ card: { name: 'Ás de Copas' } }] } }, 'AS-DE-Copas'],
    ['baralho comum: 10', { baralhoTradicional: { cards: [{ card: { name: '10 de Ouros' } }] } }, 'DEZ-DE-Ouros'],
    ['búzios', { buzios: { oduName: 'Òbàrà', openCount: 6 } }, 'OBARA-CERTO'],
    ['numerologia', { numerology: { lifePathNumber: 7 } }, 'SETE-CERTO'],
    ['cabala', { cabala: { sephirahName: 'Hod (Glória)' } }, 'HOD-CERTO'],
    ['astrologia', { astrology: { sunSign: 'Touro' } }, 'TOURO-CERTO'],
    ['moedas', { moedas: {} }, 'MOEDAS-CERTO'],
    ['dados', { dados: {} }, 'DADOS-CERTO'],
  ])('%s', async (_nome, raw, esperado) => {
    const texto = await contexto(raw);
    expect(texto).toContain(esperado);
    expect(texto).not.toContain('ESTRELA-ERRADA');
  });

  it('a consulta completa leva todos os jogos de uma vez', async () => {
    const texto = await contexto({
      tarotSpread: [{ card: { name: 'A Estrela' } }, { card: { name: 'O Hierofante' } }, { card: { name: 'O Enforcado' } }],
      baralhoCigano: { cards: [{ card: { name: 'A Serpente' } }] },
      baralhoTradicional: { cards: [{ card: { name: 'Ás de Copas' } }, { card: { name: '10 de Ouros' } }] },
      buzios: { oduName: 'Òbàrà', openCount: 6 }, moedas: {}, dados: {},
      numerology: { lifePathNumber: 7 }, cabala: { sephirahName: 'Hod (Glória)' }, astrology: { sunSign: 'Touro' },
    }, 'meus caminhos');
    for (const t of ['ESTRELA-DO', 'PAPA-DO', 'ENFORCADO-DO', 'COBRA-DO', 'AS-DE-Copas', 'DEZ-DE-Ouros', 'OBARA', 'MOEDAS', 'DADOS', 'SETE', 'HOD', 'TOURO']) expect(texto).toContain(t);
  });

  it('em lista, leva só a linha do que saiu', async () => {
    const texto = await contexto({ baralhoTradicional: { cards: [{ card: { name: '10 de Ouros' } }] } });
    expect(texto).not.toContain('AS-DE-');
    expect(texto).not.toContain('DEZ-DE-Copas');
  });

  it('búzios leem o capítulo inteiro do odù que saiu, e só dele', async () => {
    const texto = await contexto({ buzios: { oduName: 'Òbàrà', openCount: 6 } });
    for (const parte of ['OBARA-CERTO', 'PARTE-1', 'PARTE-2', 'PARTE-3', 'PARTE-4']) expect(texto).toContain(parte);
    expect(texto).not.toContain('OUTRO-ODU');
    expect(texto).toContain('TODO-EBO');
    expect(texto).toContain('EBO-DO-OBARA');
    expect(texto).toContain('SEM-CANTIGA');
    expect(texto).toContain('QUEM-PASSA');
    expect(personalidadeZePelintraSuprema()).toContain('não vira tarefa da pessoa');
  });

  it('nenhum assunto do livro é filtrado, e o sentido é o do livro', async () => {
    const excerpt = 'Osogbo: morte e suicídio, matança para o orixá e ebó.';
    const hit = { chunkId: 'c', citationLabel: '[x]', chapter: 'Os suicidas', section: 's', excerpt } as any;
    expect(pickPassages([hit], { query: 'x', take: 3 })[0].text).toBe(excerpt);
    expect(await contexto({ baralhoTradicional: { cards: [{ card: { name: '10 de Ouros' } }] } })).toContain('vale o livro');
    expect(personalidadeZePelintraSuprema()).toContain('Matança, sacrifício e oferenda fazem parte da religião');
    expect(personalidadeZePelintraSuprema()).not.toContain("abate");
  });

  describe('na rota de verdade', () => {
    const pedidos: string[] = [];
    const call = async (handler: any, body: object) => {
      let code = 0;
      let json: any;
      const res: any = { setHeader() {}, status(c: number) { code = c; return this; }, json(b: any) { json = b; return this; } };
      await handler({ method: 'POST', query: {}, body, socket: {}, headers: { authorization: 'Bearer test_token_leitor' } }, res);
      return { code, json };
    };
    beforeEach(async () => {
      pedidos.length = 0;
      await firestore.collection('users').doc('leitor').set({ uid: 'leitor', fullName: 'Ana Souza', birthDate: '1990-05-01', credits: 100, role: 'user' });
      vi.spyOn(gemini, 'executeGeminiWithFallback').mockImplementation(async (p: any) => {
        pedidos.push(p.systemInstruction);
        return { text: 'Leitura pronta.', modelUsed: 'm', attempts: 1, fallbackLevel: 0, latencyMs: 1, isFallback: false };
      });
    });

    it('leitura, sintonia amorosa e chat recebem os trechos', async () => {
      expect((await call(reading, { type: 'astrology', idempotencyKey: `a${Date.now()}` })).code).toBe(200);
      expect(pedidos[0]).toContain('TOURO-CERTO');
      expect((await call(love, { fullName2: 'Beto Lima', birthDate2: '1988-04-01', idempotencyKey: `b${Date.now()}` })).code).toBe(200);
      expect(pedidos[1]).toContain('TOURO-CERTO');
      expect(pedidos[1]).toContain('ARIES-CERTO');
      expect((await call(chat, { message: 'o que é Obará nos búzios, Xangô e riqueza?', history: [], idempotencyKey: `c${Date.now()}` })).code).toBe(200);
      expect(pedidos[2]).toContain('OBARA-CERTO');
    });

    it('se o livro não abre, tenta duas vezes, não responde sem ele e devolve os 5 créditos', async () => {
      const db = fakeFirestore();
      let vezes = 0;
      db.collection = () => { vezes++; throw new Error('banco fora'); };
      cloud.__useCloudForTests(db);
      const saldo = async () => (await firestore.collection('users').doc('leitor').get()).data()!.credits;
      const antes = await saldo();
      const pedidosLivro = [
        [reading, { type: 'tarot', idempotencyKey: `d${Math.random()}` }],
        [love, { fullName2: 'Beto Lima', birthDate2: '1988-04-01', idempotencyKey: `e${Math.random()}` }],
        [chat, { message: 'vou conseguir um emprego melhor?', history: [], idempotencyKey: `f${Math.random()}` }],
      ] as const;
      for (const [rota, corpo] of pedidosLivro) {
        const r = await call(rota, corpo);
        expect(r.code).toBeGreaterThanOrEqual(500);
        expect(r.json.error).toContain('5 créditos já voltaram');
      }
      expect(pedidos).toHaveLength(0);
      expect(vezes).toBeGreaterThanOrEqual(6);
      expect(await saldo()).toBe(antes);
    });

    it('o aprofundamento continua no livro do que já saiu', async () => {
      const conversationId = 'conversa-teste-1';
      await call(chat, { message: 'e qual o conselho desse odù?', history: [{ role: 'user', text: 'o que é Obará nos búzios?' }, { role: 'model', text: 'O odù Obará fala de riqueza.' }], conversationId, idempotencyKey: `g${Math.random()}` });
      expect(pedidos[0]).toContain('OBARA-CERTO');
    });

    it('orixá pelo nome abre a seção dele no livro', () => {
      expect(perguntasLivres('quem é Oxum?')[0].wholeSection!.start.test('Ọ̀ṣun')).toBe(true);
      expect(perguntasLivres('qualidades de Xangô')[0].wholeSection!.start.test('As qualidades de Ṣàngó')).toBe(true);
      expect(perguntasLivres('ele vai voltar para mim ainda este ano ou eu preciso esquecer?')[0].wholeSection).toBeUndefined();
    });
  });
});
