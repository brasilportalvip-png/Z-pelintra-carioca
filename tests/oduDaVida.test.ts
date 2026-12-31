import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { firestore as banco } from '../serverlib/_firebaseAdmin.js';
import { completarResumo, escreverPreceitos, escreverTrabalhos, oduDaVida, pedeTrabalho, mesaDoOduDaVida, pedeOduDaVida, trabalhosDoCapitulo } from '../serverlib/odu.js';
import { oduDasMaos } from '../src/oraculos/omoOdu.js';
import { ifaOdu } from '../src/oraculos/ifaEngine.js';
import { getBookContext, oracleBookQuestions } from '../serverlib/services/bookContextService.js';
import * as cloud from '../serverlib/services/ragCloud.js';
import { fakeFirestore } from './helpers/fakeFirestore.js';

const CAPITULO = [
  '# Ìrosùn Òtúrúpọ̀n (Irosotrupon)', 'Sinal no opelê: perna direita Ìrosùn, perna esquerda Òtúrúpọ̀n.',
  '## 1. Reza do odù', 'Reza de ensaio, com palavras de teste.',
  '## 2. O que Ìrosùn Òtúrúpọ̀n diz na consulta', '• Primeira fala de ensaio do odù.',
  '## 3. O que nasceu neste odù', '• Nasceu a coisa de ensaio.',
  '## 4. Preceitos', '• Preceito de ensaio, só para teste.',
  '## 6. Amuleto de defesa (atrás da porta)', 'Material de ensaio dentro de um pano vermelho.',
  '## 7. Resumo para a leitura', '• Conselho central: conselho de ensaio.',
  '# Ọ̀yẹ̀kú Ogbè (Oyekunilogbe)', '## 2. O que Ọ̀yẹ̀kú Ogbè diz na consulta', '• Fala de viagem e de demora.',
  '## 6. Trabalhos de Ọ̀yẹ̀kú Ogbè', '1. Pó para conseguir coisas boas. Modo de ensaio um.\n\n2. Banho. Modo de ensaio dois.\n\n3. Para agradar Ọ̀ṣun. Modo de ensaio três.',
  '# Os sentidos ampliados de cada carta', '• 4 A Casa — Sentido de ensaio da casa.\n\n• 14 A Raposa — Sentido de ensaio da raposa.',
].join('\n\n');

describe('O odù da vida', () => {
  it('sai das oito mãos como no exemplo do livro: 3, 6, 8, 7, 9, 13, 15 e 2 dão Ìká Òdí', () => {
    expect(oduDasMaos([3, 6, 8, 7, 9, 13, 15, 2]).name).toBe('Ìká Òdí');
  });
  it('entende quem quer o odù da vida e quem quer a caída do momento', () => {
    for (const q of ['qual meu odu verdadeiro e qual ebo fazer', 'Qual é o meu odù de nascimento?', 'qual o meu odu', 'de que odu eu sou?', 'qual odu me rege?', 'qual o odu que rege minha vida', 'quero saber meu odu pessoal', 'meu odu verdadeiro hoje', 'sou filho de qual odu']) expect(pedeOduDaVida(q), q).toBe(true);
    for (const q of ['qual meu odu de hoje', 'consulte o Ifá para mim', 'me fala do odu 7', 'ebó de Odi', 'meu marido vai voltar?', 'o que este odù diz para mim?', 'jogue os búzios para mim', 'qual meu odu desta semana']) expect(pedeOduDaVida(q), q).toBe(false);
  });
  it('joga uma vez só e guarda na conta, mesmo com dois pedidos juntos', async () => {
    const uid = `vida_${Date.now()}`;
    await banco.collection('users').doc(uid).set({ uid, credits: 9 });
    const [a, b] = await Promise.all([oduDaVida(banco, uid), oduDaVida(banco, uid)]);
    const c = await oduDaVida(banco, uid);
    expect([a.novo, b.novo].filter(Boolean)).toHaveLength(1);
    expect(b.odu.maos).toEqual(a.odu.maos);
    expect(c).toMatchObject({ novo: false, odu: { maos: a.odu.maos, pontos: a.odu.pontos } });
    expect((await banco.collection('users').doc(uid).get()).data().credits).toBe(9);
  });
  it('conta as oito mãos, os quatro pontos e diz quem confirma', () => {
    const { regra } = mesaDoOduDaVida({ odu: { maos: [3, 6, 8, 7, 9, 13, 15, 2], pontos: [8, 11, 1, 5], em: '2026-12-31T13:00:00Z' }, novo: false }, 'America/Sao_Paulo');
    for (const t of ['Ìká Òdí', '3, 6, 8, 7, 9, 13, 15, 2', '31/12/2026', 'Ìsẹ̀fá', 'ligado a Exu e a Egún']) expect(regra).toContain(t);
  });
});

describe('O capítulo do odù chega inteiro', () => {
  const abrir = async (raw: any) => getBookContext(oracleBookQuestions(raw, ''));
  beforeEach(async () => {
    const db = fakeFirestore();
    cloud.__useCloudForTests(db as any);
    await cloud.cloudIngest([{ title: 'Livro da casa', tradition: 'Umbanda', content: CAPITULO } as any]);
    for (let i = 0; i < 50; i++) if ((await cloud.cloudPrepare()).done) break;
  });
  afterEach(() => { cloud.__useCloudForTests(null); });
  it('com a reza, o que nasceu e o amuleto, que antes ficavam de fora', async () => {
    const livro = await abrir({ ifa: ifaOdu(4, 11) });
    for (const t of ['Reza de ensaio', 'Nasceu a coisa', 'Amuleto de defesa', 'pano vermelho', 'conselho de ensaio']) expect(livro).toContain(t);
    expect(trabalhosDoCapitulo(livro, 'Ìrosùn Òtúrúpọ̀n').map((t) => t.titulo)).toEqual(['Amuleto de defesa (atrás da porta)']);
    const texto = escreverTrabalhos('Leitura dele.\n\nO que você teme?', livro, 'Ìrosùn Òtúrúpọ̀n');
    expect(texto).toMatch(/Amuleto de defesa[\s\S]*pano vermelho[\s\S]*O que você teme\?$/);
    // Mesmo que a resposta já tenha falado do amuleto, a receita do livro sai inteira.
    expect(escreverTrabalhos('O amuleto de defesa serve.', livro, 'Ìrosùn Òtúrúpọ̀n')).toContain('Material de ensaio dentro de um pano vermelho.');
  });
  it('cada trabalho numerado sai uma vez, com as palavras do livro; pedido pelo nome, vem só ele inteiro', async () => {
    const livro = await abrir({ ifa: ifaOdu(1, 0) });
    expect(trabalhosDoCapitulo(livro, 'Ọ̀yẹ̀kú Ogbè')).toHaveLength(3);
    const todos = escreverTrabalhos('Tome o banho e agrade Ọ̀ṣun.', livro, 'Ọ̀yẹ̀kú Ogbè', 'qual meu odu e qual ebo fazer');
    for (const t of ['Pó para conseguir coisas boas:** Modo de ensaio um.', 'Banho:** Modo de ensaio dois.', 'Para agradar Ọ̀ṣun:** Modo de ensaio três.']) expect(todos.split(t)).toHaveLength(2);
    const um = escreverTrabalhos('Certo.', livro, 'Ọ̀yẹ̀kú Ogbè', 'me ensina o banho de Oyeku Ogbe');
    expect(um).toContain('Modo de ensaio dois.');
    expect(um).not.toContain('Modo de ensaio um.');
    expect(um).toContain('O livro traz ainda em Ọ̀yẹ̀kú Ogbè:** Pó para conseguir coisas boas; Para agradar Ọ̀ṣun');
  });
  it('avisa do perigo que o trabalho tem e completa o ire e o osogbo que faltaram', () => {
    const linha = (secao: string, texto: string) => `1. [Livro | Ọ̀yẹ̀kú Ogbè (x) › ${secao} | p. 1]: "${texto}"`;
    expect(escreverTrabalhos('Certo.', linha('6. Trabalhos', '1. Lamparina. Azougue e pólvora no pavio. 2. Garrafada. Tomam-se três doses.'), 'Ọ̀yẹ̀kú Ogbè')).toMatch(/Cuidado:\*\* Pólvora[\s\S]*mercúrio[\s\S]*médico/);
    const resumo = linha('7. Resumo para a leitura', '• Ire: viagem, casa própria. • Osogbo: prisão, comida enfeitiçada, traição. • Conselho central: esperar.');
    const texto = completarResumo('Fala de viagem, da casa própria e de traição.\n\nPara que você quer o ebó?', resumo, 'Ọ̀yẹ̀kú Ogbè');
    expect(texto).toContain('sentença: prisão; comida enfeitiçada.');
    expect(texto).not.toContain('No ire');
    expect(texto.endsWith('Para que você quer o ebó?')).toBe(true);
  });
  it('não perde a explicação de antes do número, o subtítulo solto nem o Èṣù do odù', () => {
    const linha = (cap: string, secao: string, texto: string) => `1. [Livro | ${cap} › ${secao} | p. 1]: "${texto}"`;
    const livro = [
      linha('Subtítulo solto do ensaio', '2. O que Ọ̀yẹ̀kú Ogbè diz na consulta', '• Fala de ensaio.'),
      // O mesmo trecho, achado pela busca, traz autor e tradição na etiqueta.
      linha('Autor | Tradição | Subtítulo solto do ensaio', '5. Trabalhos', 'Explicação de ensaio: 1. Paz de ensaio. Modo um. 2. Porta de ensaio. Modo dois.'),
      linha('Ọ̀yẹ̀kú Ogbè (x)', '6. Èṣù de Ọ̀yẹ̀kú Ogbè: Èṣù Fulano', 'Carga de ensaio.'),
      linha('Ọ̀yẹ̀kú Méjì (y)', '5. Trabalhos', '1. Do vizinho. Modo do vizinho.'),
    ].join('\n');
    const todos = escreverTrabalhos('Certo.', livro, 'Ọ̀yẹ̀kú Ogbè', 'qual ebó fazer');
    for (const t of ['Explicação de ensaio:', 'Modo um.', 'Modo dois.', 'Èṣù Fulano. Para receber um deles inteiro']) expect(todos).toContain(t);
    for (const t of ['Carga de ensaio', 'vizinho']) expect(todos).not.toContain(t);
    expect(escreverTrabalhos('Certo.', livro, 'Ọ̀yẹ̀kú Ogbè', 'trabalho Exu Fulano Oyeku Ogbe')).toContain('Carga de ensaio.');
  });
  it('escreve os preceitos do odù da vida com as palavras do livro, sem repetir os do vizinho', () => {
    const linha = (cap: string, secao: string, texto: string) => `1. [Livro | ${cap} › ${secao} | p. 1]: "${texto}"`;
    const livro = [
      linha('Ọ̀yẹ̀kú Ogbè (x)', '5. Preceitos', '• O awo de ensaio não come. • Regra dois; e mais. Código de ética do awo neste odù: respeito.'),
      linha('Ọ̀yẹ̀kú Méjì (y)', '5. Preceitos', '• Regra do vizinho.'),
      linha('Ọ̀yẹ̀kú Ogbè (x)', '4. O que Ọ̀yẹ̀kú Ogbè diz na consulta', '• Para a mulher: tem um parasita de ensaio.'),
      linha('Ọ̀yẹ̀kú Ogbè (x)', '7. Resumo para a leitura', '• Ire: viagem. • Osogbo: feitiçaria e maus sonhos, esterilidade por parasita. • Conselho central: esperar.'),
    ].join('\n');
    const texto = escreverPreceitos('Fala.\n\nQuer?', livro, 'Ọ̀yẹ̀kú Ogbè');
    expect(texto).toMatch(/\n- O awo de ensaio não come\.\n- Regra dois; e mais\.\n- Código de ética do awo neste odù: respeito\.\n\nQuer\?$/);
    expect(texto).not.toContain('vizinho');
    expect(escreverPreceitos('Fala.', livro, 'Ogbè Òdí')).toBe('Fala.');
    const resumo = completarResumo('Fala de viagem, feitiçaria e pesadelos.', livro, 'Ọ̀yẹ̀kú Ogbè');
    expect(resumo).toContain('sentença: esterilidade por parasita (na mulher).');
  });
  it('sabe quando é trabalho do odù e quando é emprego ou reza', () => {
    for (const f of ['qual ebó fazer?', 'trabalho Paz na casa Osa Meji', 'me ensina o trabalho paz na casa', 'que banho eu tomo?']) expect(pedeTrabalho(f), f).toBe(true);
    for (const f of ['vou arrumar trabalho? joga ifá', 'meu trabalho está ruim', 'me ensina a reza de Osa Meji', 'me fala do odu Osa Meji']) expect(pedeTrabalho(f), f).toBe(false);
  });
  it('a carta cigana leva também o sentido ampliado dela, e só dela', async () => {
    const livro = await abrir({ baralhoCigano: { cards: [{ card: { number: 4, name: 'A Casa' } }] } });
    expect(livro).toContain('Sentido de ensaio da casa');
    expect(livro).not.toContain('ensaio da raposa');
  });
});
