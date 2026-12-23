import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as cloud from '../serverlib/services/ragCloud.js';
import * as gemini from '../serverlib/services/geminiService.js';
import { getBookContext, oracleBookQuestions } from '../serverlib/services/bookContextService.js';
import { firestore } from '../serverlib/_firebaseAdmin.js';
import reading from '../api/reading.js';
import { IFA_ODUS, ifaOdu, throwOpele } from '../src/oraculos/ifaEngine.js';
import { phaseName, readSky } from '../src/oraculos/skyEngine.js';
import { angelByNumber, guardianAngel } from '../src/oraculos/angelsEngine.js';
import { daimonByNumber } from '../src/oraculos/daimonsEngine.js';
import { drawHebrewLetters, HEBREW_LETTERS } from '../src/oraculos/hebrewLettersEngine.js';
import { calculateCabala } from '../src/oraculos/cabalaEngine.js';
import { personalidadeZePelintraSuprema } from '../src/oraculos/zePelintraPersona.js';
import { ORACLE_TITLES } from '../src/config/oracleTitles.js';
import { OracleReadingRequestSchema } from '../serverlib/validation/schemas.js';
import { fakeFirestore } from './helpers/fakeFirestore.js';

const NOVOS = ['ifa_256', 'lua_ceu', 'cabala_letras', 'buzios_completo', 'anjos_72', 'daimons_72'];

describe('Motores dos novos oráculos', () => {
  it('Ifá tem 256 odùs diferentes e o opelê sempre cai em um deles', () => {
    expect(new Set(IFA_ODUS.map((o) => o.marks.join())).size).toBe(16);
    const nomes = IFA_ODUS.flatMap((_, r) => IFA_ODUS.map((__, l) => ifaOdu(r, l).name));
    expect(new Set(nomes).size).toBe(256);
    expect(ifaOdu(0, 0)).toMatchObject({ name: 'Èjì Ogbè', position: 1, isMeji: true });
    // Livro, p. 100: perna direita Ọ̀yẹ̀kú, perna esquerda Ìrosùn
    expect(ifaOdu(1, 4)).toMatchObject({ name: 'Ọ̀yẹ̀kú Ìrosùn', signal: [['I', 'II'], ['I', 'II'], ['II', 'II'], ['II', 'II']] });
    for (let i = 0; i < 300; i++) expect(nomes).toContain(throwOpele().name);
  });

  it('o céu bate com fatos conhecidos', () => {
    // eclipse total do Sol de 8/4/2024 (Lua nova em Áries, Mercúrio retrógrado)
    const eclipse = readSky(new Date('2024-04-08T18:21:00Z'));
    expect(eclipse).toMatchObject({ phase: 'Lua nova', illumination: 0, moonSign: 'Áries', sunSign: 'Áries' });
    expect(eclipse.planets.find((p) => p.name === 'Mercúrio')!.retrograde).toBe(true);
    expect(readSky(new Date('2025-01-13T22:27:00Z'))).toMatchObject({ phase: 'Lua cheia', illumination: 100, moonSign: 'Câncer' });
    expect([90, 270].map(phaseName)).toEqual(['Lua crescente', 'Lua minguante']);
    expect(readSky(new Date(), 'fuso/errado').nextPhases).toHaveLength(4);
  });

  it('o anjo da guarda segue a posição do Sol no nascimento', () => {
    expect(guardianAngel('1990-03-22')).toMatchObject({ number: 1, name: 'Vehuiah', choir: 'Serafins' });
    expect(guardianAngel('1985-04-12')).toMatchObject({ number: 5, name: 'Mahasiah', degrees: '20° a 25° de Áries' });
    expect(guardianAngel('1990-07-04')).toMatchObject({ number: 21, name: 'Nelchael', choir: 'Tronos' });
    expect(guardianAngel('1990-03-18')).toMatchObject({ number: 72, name: 'Mumiah', choir: 'Anjos' });
    expect(calculateCabala('1990-07-04').guardianAngel.name).toBe('Nelchael');
    expect(new Set(Array.from({ length: 72 }, (_, i) => angelByNumber(i + 1).name)).size).toBe(72);
  });

  it('72 daimons, cada um com o anjo de mesmo número, e 3 letras diferentes', () => {
    expect(new Set(Array.from({ length: 72 }, (_, i) => daimonByNumber(i + 1).name)).size).toBe(72);
    expect(daimonByNumber(3)).toMatchObject({ name: 'Vassago', title: 'príncipe', balancingAngel: { name: 'Sitael' } });
    expect(HEBREW_LETTERS).toHaveLength(22);
    expect(new Set(drawHebrewLetters().map((d) => d.letter.name)).size).toBe(3);
  });

  it('todo oráculo aceito pelo servidor tem nome na tela', () => {
    for (const type of OracleReadingRequestSchema.shape.type.options) expect(ORACLE_TITLES[type], type).toBeTruthy();
  });
});

describe('Novos oráculos com o livro', () => {
  beforeEach(async () => {
    cloud.__useCloudForTests(fakeFirestore());
    const enchimento = Array.from({ length: 30 }, (_, i) => `# Outro tema ${i}\n\nTexto comum que diz na consulta coisas do capítulo ${i}.\n`);
    await cloud.cloudIngest([{ title: 'Livro', tradition: 'Umbanda', content: [
      '[Página 100]\n# Ọ̀yẹ̀kú Ìrosùn (Oyekubiroso)\n\nSinal no opelê: perna direita Ọ̀yẹ̀kú, perna esquerda Ìrosùn. ABERTURA-CERTA.\n',
      '## 2. O que Ọ̀yẹ̀kú Ìrosùn diz na consulta\n\n• CONSULTA-CERTA: os bons pensamentos viram boas ações.\n• O doente não se recupera: representa morte certa.\n',
      '## 5. Itans\n\nITAN-CERTO: Olofin aprendeu a respeitar o mais novo.\n',
      '## 6. Resumo para a leitura\n\n• Ire: RESUMO-CERTO, sucesso, morte certa do doente, calúnia vencida.\n',
      '[Página 101]\n# Ọ̀yẹ̀kú Ọ̀bàrà (Oyekubara)\n\nCAPITULO-ERRADO\n\n## 6. Resumo para a leitura\n\nRESUMO-ERRADO do outro odù.\n',
      '[Página 200]\n# As fases da Lua\n\nLua cheia — LUA-CERTA as energias no auge para pedidos e gratidão\n\nLua nova — é a fase da magia negra: maldições; recolhimento\n',
      '# O Sol, a Lua e o Ascendente em cada signo\n\nTouro — firme | TOURO-DA-LUA segurança e carinho | calmo\n',
      '# As 22 letras e os caminhos\n\n• Letra: א — Nome: Aleph; ALEPH-CERTO Sentido da palavra: boi; Caminho: 11\n',
      '# Os gênios do bem\n\n• Gênio: 5 — Nome (no livro): Mahasiah; Influência boa: ANJO-CERTO nas artes\n\n• Gênio: 3 — Nome (no livro): Sitael; Influência boa: SITAEL-CERTO bondoso\n',
      '# Os 72 espíritos da Goetia\n\n• Nº: 3 — Espírito: Vassago; DAIMON-CERTO é de boa natureza e descobre as coisas perdidas\n',
      ...enchimento,
    ].join('\n') }]);
    await cloud.cloudPrepare();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    cloud.__useCloudForTests(null);
  });
  const ctx = (raw: any) => getBookContext(oracleBookQuestions(raw, ''));

  it('Ifá lê o capítulo certo inteiro, sem cortar nada', async () => {
    const t = await ctx({ ifa: ifaOdu(1, 4) });
    for (const x of ['ABERTURA-CERTA', 'CONSULTA-CERTA', 'ITAN-CERTO', 'RESUMO-CERTO', 'calúnia vencida', 'morte certa do doente', 'O doente não se recupera']) expect(t).toContain(x);
    expect(t).not.toMatch(/ERRADO/);
  });

  it('Lua, letras, anjos e daimons acham a linha certa', async () => {
    const lua = await ctx({ ceu: { phase: 'Lua cheia', moonSign: 'Touro' } });
    expect(lua).toContain('LUA-CERTA');
    expect(lua).toContain('TOURO-DA-LUA');
    expect(await ctx({ letras: [{ label: 'x', letter: HEBREW_LETTERS[0] }] })).toContain('ALEPH-CERTO');
    expect(await ctx({ anjos: { guardiao: guardianAngel('1985-04-12'), mensageiro: angelByNumber(3) } })).toMatch(/ANJO-CERTO[\s\S]*SITAEL-CERTO/);
    expect(await ctx({ daimon: daimonByNumber(3) })).toMatch(/DAIMON-CERTO[\s\S]*SITAEL-CERTO/);
  });

  it('o livro passa inteiro, inclusive Lua nova, sacrifício e osogbo', async () => {
    expect(await ctx({ ceu: { phase: 'Lua nova', moonSign: 'Touro' } })).toContain('magia negra: maldições');
    expect(personalidadeZePelintraSuprema()).toContain('como o livro ensina, sem amenizar');
  });

  it.each(NOVOS)('%s funciona na rota, com e sem a IA', async (type) => {
    await firestore.collection('users').doc('novo').set({ uid: 'novo', fullName: 'Ana Souza', birthDate: '1985-04-12', credits: 100, role: 'user' });
    const pedidos: any[] = [];
    let texto = 'Leitura pronta.';
    vi.spyOn(gemini, 'executeGeminiWithFallback').mockImplementation(async (p: any) => {
      pedidos.push(p);
      return { text: texto, modelUsed: 'm', attempts: 1, fallbackLevel: 0, latencyMs: 1, isFallback: false };
    });
    const call = async (n: string) => {
      let code = 0;
      let json: any;
      const res: any = { setHeader() {}, status(c: number) { code = c; return this; }, json(b: any) { json = b; return this; } };
      await reading({ method: 'POST', query: {}, body: { type, question: 'Meus caminhos?', idempotencyKey: `${type}${n}${Date.now()}` }, socket: {}, headers: { authorization: 'Bearer test_token_novo' } } as any, res);
      return { code, json };
    };
    const ok = await call('a');
    expect(ok.code).toBe(200);
    expect(ok.json.readingRecord.oracleType).toBe(type);
    expect(Object.keys(pedidos[0].rawOracleResult).length).toBeGreaterThan(0);
    if (type === 'daimons_72') expect(pedidos[0].systemInstruction).toContain('como o livro apresenta');
    texto = '';
    const local = await call('b');
    expect(local.code).toBe(200);
    expect(local.json.reading).toMatch(/<h4>/);
    expect(local.json.reading).not.toMatch(/undefined|\[object/);
  });
});
