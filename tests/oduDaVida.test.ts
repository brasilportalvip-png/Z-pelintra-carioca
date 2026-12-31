import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { firestore as banco } from '../serverlib/_firebaseAdmin.js';
import { dispensaEscolha, blocoDaConsulta, blocoDoResumo, continuaOdu, escreverPreceitos, escreverTrabalhos, itansDoCapitulo, moldeDoOdu, montarOdu, oduDaVida, pedeTrabalho, mesaDoOduDaVida, pedeOduDaVida, trabalhosDoCapitulo } from '../serverlib/odu.js';
import { oduDasMaos } from '../src/oraculos/omoOdu.js';
import { namedOdu, primeiroOdu } from '../src/oraculos/chatOracle.js';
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
    const { regra, abertura } = mesaDoOduDaVida({ odu: { maos: [3, 6, 8, 7, 9, 13, 15, 2], pontos: [8, 11, 1, 5], em: '2026-12-31T13:00:00Z' }, novo: false }, 'America/Sao_Paulo');
    for (const t of ['Ìká Òdí', '3, 6, 8, 7, 9, 13, 15, 2', '31/12/2026', 'Ìsẹ̀fá', 'ligado a Exu e a Egún']) expect(regra).toContain(t);
    // Isto o site escreve: ninguém precisa copiar número.
    for (const t of ['Ìká Òdí', '31/12/2026', 'Ìsẹ̀fá']) expect(abertura).toContain(t);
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
  it('avisa do perigo que o trabalho tem', () => {
    const linha = (secao: string, texto: string) => `1. [Livro | Ọ̀yẹ̀kú Ogbè (x) › ${secao} | p. 1]: "${texto}"`;
    expect(escreverTrabalhos('Certo.', linha('6. Trabalhos', '1. Lamparina. Azougue e pólvora no pavio. 2. Garrafada. Tomam-se três doses.'), 'Ọ̀yẹ̀kú Ogbè')).toMatch(/Cuidado:\*\* Pólvora[\s\S]*mercúrio[\s\S]*médico/);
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
    const resumo = blocoDoResumo(livro, 'Ọ̀yẹ̀kú Ogbè');
    expect(resumo).toContain('- **Ire:** viagem.');
    expect(resumo).toContain('sentença:** feitiçaria e maus sonhos, esterilidade por parasita (na mulher).');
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

describe('O que é do livro sai do livro', () => {
  const linha = (secao: string, texto: string) => `1. [Livro | Ọ̀yẹ̀kú Ogbè (x) › ${secao} | p. 1]: "${texto}"`;
  const livro = [
    linha('Abertura', 'Sinal no opelê: sinal de ensaio. ¶ II I II I II I II I ¶ Natureza: odù de ensaio. Folhas: folha de ensaio.'),
    linha('1. Reza do odù', 'Reza de ensaio: ¶ Palavra de ensaio.'),
    linha('2. O que Ọ̀yẹ̀kú Ogbè diz na consulta', '• Fala de ensaio. • Saúde: cuidado de ensaio.'),
    linha('3. Itans de Ọ̀yẹ̀kú Ogbè', 'O barco de ensaio. Aqui um homem de ensaio foi viajar. ¶ Ele voltou com ¶ duas canoas de ensaio, e fez a festa que tinha prometido ao pai, com toda a gente da aldeia de ensaio reunida. ¶ A mulher que fez ebó com Ogbè Òdí. Aqui uma mulher de ensaio foi ao mercado e comprou três coisas de ensaio, e nenhuma das três servia para o que ela queria fazer em casa naquele dia de festa de ensaio.'),
    linha('5. Preceitos', '• Regra de ensaio.'),
    linha('6. Trabalhos', '1. Paz de ensaio. Modo um. 2. Porta de ensaio. Modo dois.'),
    linha('7. Resumo para a leitura', '• Ire: viagem. • Osogbo: prisão. • Conselho central: esperar.'),
  ].join('\n');
  const odu = 'Ọ̀yẹ̀kú Ogbè';
  it('separa os itans pelo nome e não corta a história na virada da página', () => {
    const [barco, mulher] = itansDoCapitulo(livro, odu);
    expect(barco.titulo).toBe('O barco de ensaio');
    expect(barco.texto).toContain('Ele voltou com duas canoas de ensaio');
    expect(mulher.titulo).toBe('A mulher que fez ebó com Ogbè Òdí');
  });
  it('monta a resposta inteira na ordem, sem frase de susto e com a pergunta no fim', () => {
    const fala = 'O perigo é iminente. O odù fala de viagem.\n\nVocê teme o quê?\n\n[[TRABALHOS 2]]\n\n[[ITAN 2]]';
    const texto = montarOdu(fala, livro, odu, { livre: true, abertura: 'Abertura de ensaio.', leitura: true, vida: true, ebo: true, pergunta: 'qual meu odu e qual ebo fazer', oferta: 'Convite de ensaio.' });
    const ordem = ['Abertura de ensaio.', 'O odù fala de viagem.', 'pela sua pergunta:** Porta de ensaio.', '(II I / II I / II I / II I)', '- **Folhas:** folha de ensaio.', '- Fala de ensaio.', '- **Saúde:** cuidado de ensaio.', 'aviso, não sentença', '**Ire:** viagem.', 'como está no livro: A mulher que fez ebó', 'nenhuma das três servia', 'Outros itans de Ọ̀yẹ̀kú Ogbè no livro:** O barco de ensaio', 'traz ainda:** Reza do odù.', 'Regra de ensaio.', 'Modo um.', 'Modo dois.', 'Convite de ensaio.', 'Para que você quer o ebó'].map((t) => texto.indexOf(t));
    expect(ordem.every((n, i) => n >= 0 && (!i || n > ordem[i - 1])), JSON.stringify(ordem)).toBe(true);
    expect(texto).not.toMatch(/iminente|ITAN 2|TRABALHOS 2|¶|Você teme/);
    expect(texto.endsWith('?')).toBe(true);
  });
  it('sem número de itan, ou com número que não existe, o itan sai do mesmo jeito', () => {
    for (const fim of ['', '\n\n[[ITAN 9]]']) expect(montarOdu(`Fala de barco.${fim}`, livro, odu, { leitura: true })).toMatch(/Itan de Ọ̀yẹ̀kú Ogbè, como está no livro: O barco/);
  });
  it('itan pedido pelo nome vem inteiro, mesmo com ebó ou outro odù no nome', () => {
    const pergunta = 'itan A mulher que fez ebó com Ogbè Òdí, Ọ̀yẹ̀kú Ogbè';
    expect(namedOdu(pergunta)?.name).toBe(odu);
    const texto = montarOdu('Certo.', livro, odu, { ebo: pedeTrabalho(pergunta), pergunta });
    expect(texto).toContain('nenhuma das três servia');
    expect(texto).not.toContain('Modo um.');
  });
  it('depois da resposta, a pessoa continua no mesmo odù sem repetir o nome dele', () => {
    const antes = montarOdu('Fala.', livro, odu, { abertura: `O seu odù é **${odu}**.`, leitura: true, vida: true, ebo: true, pergunta: 'qual meu odu e qual ebo fazer' });
    expect(continuaOdu('Inimigo', antes)).toBe(`Ebó de ${odu} para Inimigo`);
    expect(continuaOdu('Porta de ensaio', antes)).toBe(`trabalho Porta de ensaio ${odu}`);
    expect(continuaOdu('a mulher que fez ebó com Ogbè Òdí', antes)).toBe(`itan a mulher que fez ebó com Ogbè Òdí ${odu}`);
    expect(continuaOdu('o que mais o livro ensina sobre isso?', antes)).toBe(`O que mais o livro traz em ${odu}?`);
    // Mudou de assunto ou pediu jogo: a pergunta segue como veio.
    for (const f of ['meu amor vai voltar?', 'jogue os búzios', 'me ensina a reza de Ogum', 'minha mãe morreu', 'me fala de Obara Meji']) expect(continuaOdu(f, antes), f).toBe(f);
    expect(continuaOdu('Inimigo', 'Conversa de outro assunto.')).toBe('Inimigo');
  });
  it('dito para que é o ebó, vai inteiro só o que serve; pedido "o que mais", vem o que faltava do capítulo', () => {
    const um = montarOdu('Certo.\n\n[[TRABALHOS 2]]', livro, odu, { ebo: true, pergunta: `Ebó de ${odu} para inimigo` });
    expect(um).toContain('Modo dois.');
    expect(um).not.toMatch(/Modo um\.|Para que você quer/);
    expect(um).toContain('Paz de ensaio');
    const mais = montarOdu('Certo.', livro, odu, { leitura: true, pergunta: `O que mais o livro traz em ${odu}?` });
    expect(mais).toContain('Palavra de ensaio.');
    expect(mais).not.toContain(blocoDaConsulta(livro, odu));
  });
  it('fora do jogo feito, nada do que o modelo escreve chega à pessoa: ele só aponta os números', () => {
    const invencao = 'O livro manda uma oferenda que não existe.\n[[PONTOS DA CONSULTA 2]]\n[[TRABALHOS 2]]\n[[ITAN 2]]';
    const texto = montarOdu(invencao, livro, odu, { frase: 'Frase de ensaio.', leitura: true, vida: true, ebo: true, pergunta: 'qual meu odu e qual ebo fazer' });
    expect(texto).not.toMatch(/não existe|\[\[/);
    for (const t of ['Frase de ensaio.', 'repare nisto que Ọ̀yẹ̀kú Ogbè diz:**\n- **Saúde:** cuidado de ensaio.', 'pela sua pergunta:** Porta de ensaio.', 'como está no livro: A mulher']) expect(texto).toContain(t);
    const molde = moldeDoOdu(livro, odu, { leitura: true, ebo: true, pergunta: 'qual ebó fazer' });
    for (const t of ['VOCÊ NÃO ESCREVE TEXTO', '2. Saúde: cuidado de ensaio.', '2. Porta de ensaio: Modo dois.', '1. O barco de ensaio']) expect(molde).toContain(t);
  });
  it('itan, trabalho ou reza pelo nome saem do livro sem chamar o modelo', () => {
    expect(dispensaEscolha(livro, odu, { leitura: true, pergunta: `itan O barco de ensaio ${odu}` })).toBe(true);
    expect(dispensaEscolha(livro, odu, { leitura: true, pergunta: `reza ${odu}` })).toBe(true);
    expect(dispensaEscolha(livro, odu, { leitura: true, ebo: true, vida: true, pergunta: 'qual meu odu e qual ebo' })).toBe(false);
  });
  it('diz a quem escreve o que o site já escreve', () => {
    const molde = moldeDoOdu(livro, odu, { livre: true, leitura: true, ebo: true, pergunta: 'qual ebó fazer' });
    for (const t of ['um itan inteiro', 'todos os trabalhos', '1. O barco de ensaio', 'TRABALHOS: 1. Paz de ensaio | 2. Porta de ensaio', 'tudo o que Ọ̀yẹ̀kú Ogbè diz na consulta']) expect(molde).toContain(t);
  });
  it('no aprofundamento vale o odù da leitura, não o que um itan cita', () => {
    expect(primeiroOdu('Seu odù é Ọ̀sá Méjì. Outros itans falam de Èjì Ogbè e de Ogbè Òdí.')?.name).toBe('Ọ̀sá Méjì');
  });
});
