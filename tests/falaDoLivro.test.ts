import { expect, it } from 'vitest';
import * as F from '../serverlib/fala.js';
import { doTipoPedido, tiposPedidos } from '../serverlib/pedido.js';

const nao = (t: string, rx: RegExp) => expect(t).not.toMatch(rx);
const sim = (t: string, rx: RegExp) => expect(t).toMatch(rx);
const tem = (t: string, parte: string) => expect(t).toContain(parte);
const fim = (t: string, parte: string) => expect(t.endsWith(parte)).toBe(true);
const igual = (a: string, b: string) => expect(a).toBe(b);
const deep = (a: unknown, b: unknown) => expect(a).toEqual(b);
const DO_LIVRO = [
  '1. [Casa — Parte IX | Os axés da casa › Axé de ensaio para união | p. 1]: "• Material: um pote de teste, mel e fitas. Ponha o mel no pote e amarre com as fitas; deixe numa praça."',
  '2. [Casa — Parte XII | As 78 cartas e as suas traduções › XXI — O Mundo | p. 2]: "• Rege: Ensaio • Em resumo: Realização de teste. • Conselho: siga de teste."',
  '3. [Casa — Parte V | As divindades › Orixá de Ensaio | p. 3]: "O dono do teste. Vive na mata de ensaio e veste verde."',
  '4. [Casa — Parte IX | 7º Odu: Odi Meji › Abertura | p. 4]: "Nº — Para quê | O que se faz 245 — sorte de teste | um galo 246 — proteção de teste | folhas secas 247 — casa de teste | um coco"',
].join('\n');
const DE_CABECA = `Decida isso sem pressa, porque a escolha é sua. O livro diz: "a coruja azul manda esperar". Esse fundamento ensina calma.

Para resolver, o livro prescreve um preceito simples:

Tome um banho de alecrim com sal grosso. Ferva a água e acenda uma vela roxa. Depois devolva os restos à terra.

O que você ainda não me contou?`;

it('receita, citação e "o livro diz" só saem pela mão do site', () => {
  const vida = F.montarFala(`${DE_CABECA}\n[[LIVRO 1]]`, DO_LIVRO, { modo: 'vida', pergunta: 'meu amor esfriou' });
  nao(vida, /coruja|alecrim|vela roxa|restos|fundamento|preceito|\[\[/);
  tem(vida, 'Decida isso sem pressa, porque a escolha é sua.');
  tem(vida, '**Axé de ensaio para união, com as palavras do livro**\n**Material:** um pote de teste, mel e fitas. Ponha o mel no pote e amarre com as fitas; deixe numa praça.');
  fim(vida, 'O que você ainda não me contou?');
  // Quem disse que nada serve é respeitado; número que não existe não derruba a resposta.
  nao(F.montarFala('Decida você.\n[[LIVRO 0]]', DO_LIVRO, { modo: 'vida', pergunta: 'x' }), /com as palavras do livro/);
  sim(F.montarFala('[[LIVRO 99]]', DO_LIVRO, { modo: 'receita', pergunta: 'axé de união' }), /pote de teste/);
});

it('"o livro ensina que você…" vira fala dele; o resto que ele põe na boca do livro sai', () => {
  const limpa = (t: string) => F.limparFala(t, DO_LIVRO, 'e o trabalho?');
  igual(limpa('Com O Mundo na mesa, o livro ensina que você fecha um ciclo.'), 'Com O Mundo na mesa, você fecha um ciclo.');
  igual(limpa('Vá com calma. O livro ensina que tartaruga dourada carrega montanha.'), 'Vá com calma.');
  igual(limpa('Vá com calma. Isso se chama Ọ̀tùnbàjẹ́ na língua antiga.'), 'Vá com calma.');
  igual(limpa('O livro da casa custa R$ 97 e está na tela O livro.'), 'O livro da casa custa R$ 97 e está na tela O livro.');
});

it('o que saiu no jogo leva o texto do livro, e o ensino vem do trecho apontado', () => {
  const jogo = F.montarFala('O Mundo diz que um ciclo seu termina.\n[[LIVRO 0]]', DO_LIVRO, { modo: 'jogo', pergunta: 'x', pecas: [{ titulo: 'Coringa: O Mundo', nomes: ['O Mundo'] }], frase: 'Abro a mesa.' });
  sim(jogo, /^Abro a mesa\.\n\n/);
  tem(jogo, '**Coringa: O Mundo**\n- **Rege:** Ensaio\n- **Em resumo:** Realização de teste.\n- **Conselho:** siga de teste.');
  const quem = F.moldeDaFala(DO_LIVRO, { modo: 'ensino', pergunta: 'quem é o orixá de ensaio?' });
  const n = /(\d+)\. Orixá de Ensaio/.exec(quem)![1];
  tem(F.montarFala(`[[LIVRO ${n}]]`, DO_LIVRO, { modo: 'ensino', pergunta: 'quem é?' }), '**Orixá de Ensaio, com as palavras do livro**\nO dono do teste. Vive na mata de ensaio e veste verde.');
});

it('ebó pelo número e lista do odù saem inteiros, na ordem, com as palavras do livro', () => {
  igual(F.montarFala('', DO_LIVRO, { modo: 'receita', ebos: [246] }), '**Ebó 246, com as palavras do livro**\n**Para quê:** proteção de teste\n**O que se faz:** folhas secas');
  const lista = F.ebosInteiros(DO_LIVRO, 7);
  tem(lista, '- **Ebó 245, para quê: sorte de teste.** um galo\n- **Ebó 246, para quê: proteção de teste.** folhas secas');
  const citados = [...lista.matchAll(/^- \**Ebó (\d+)/gm)].map((m) => Number(m[1]));
  deep(citados, Array.from({ length: 37 }, (_, i) => 245 + i));
});

const DE_TIPOS = [
  '1. [Casa — Parte IX | Os axés da casa › Axé de ensaio para união de casal | p. 1]: "• Material: um pote de teste, mel e fitas. Ponha o mel no pote e amarre com as fitas; deixe numa praça."',
  '2. [Casa — Parte IX | Os banhos de ensaio › Banho de ensaio para o amor | p. 2]: "• Material: pétalas de teste e canela. Ferva a água, junte as pétalas de teste e jogue do pescoço para baixo."',
  '3. [Casa — Parte IX | As rezas de ensaio › Reza de ensaio para a casa | p. 3]: "• Diga três vezes as palavras de teste, com a mão no peito, antes de dormir e ao levantar."',
  '4. [Casa — Parte XII | As 78 cartas e as suas traduções › XXI — O Mundo | p. 4]: "• Rege: Ensaio • Em resumo: Realização de teste. • Conselho: siga de teste."',
].join('\n');
const MESA = [{ titulo: 'Coringa: O Mundo', nomes: ['O Mundo'] }];

it('pediu banho no jogo, recebe banho; pediu banho e reza, recebe um de cada', () => {
  const banho = 'Tire o tarot para mim: meu amor esfriou. O que eu faço, e qual banho o livro manda fazer?';
  nao(F.moldeDaFala(DE_TIPOS, { modo: 'jogo', pergunta: banho, pecas: MESA }), /\d\. Axé de ensaio/);
  for (const marca of ['[[LIVRO 1]]', '[[LIVRO 0]]', '[[LIVRO 99]]', '']) {
    const r = F.montarFala(`O Mundo fecha um ciclo.\n${marca}`, DE_TIPOS, { modo: 'jogo', pergunta: banho, pecas: MESA });
    tem(r, '**Banho de ensaio para o amor, com as palavras do livro**');
    nao(r, /pote de teste|Procurei no livro/);
  }
  const dois = F.montarFala('O Mundo fecha um ciclo.\n[[LIVRO 1]]', DE_TIPOS, { modo: 'jogo', pergunta: 'tire as cartas para mim: qual banho e qual reza para a minha casa?', pecas: MESA });
  tem(dois, '**Banho de ensaio para o amor');
  tem(dois, '**Reza de ensaio para a casa');
  // Doença não tira da pessoa o que ela pediu com todas as letras.
  tem(F.montarFala('O Mundo fecha um ciclo.\n[[LIVRO 0]]', DE_TIPOS, { modo: 'jogo', pergunta: 'tire as cartas para mim: qual banho para a minha saúde?', pecas: MESA, acolher: true }), '**Banho de ensaio');
});

it('o que o livro não tem é dito com franqueza, e quem não pediu receita não recebe à força', () => {
  const r = F.montarFala('[[LIVRO 1]]', DE_TIPOS, { modo: 'receita', pergunta: 'me ensina uma defumação para união' });
  sim(r, /^Procurei no livro e não achei uma defumação para isso\. O que ele traz para o seu caso está abaixo, inteiro\.\n\n\*\*/);
  nao(F.montarFala('O Mundo fecha um ciclo.\n[[LIVRO 0]]', DE_TIPOS, { modo: 'jogo', pergunta: 'tire as cartas para mim: meu amor volta?', pecas: MESA }), /Banho de ensaio|Axé de ensaio|Procurei/);
});

it('entende o que foi pedido, e procura no livro a seção certa', () => {
  deep(tiposPedidos('qual banho e qual vela eu faço?'), ['banho', 'vela']);
  deep(tiposPedidos('me ensina uma reza'), ['reza']);
  deep(tiposPedidos('a minha reza foi ouvida?'), []);
  deep(tiposPedidos('meu amor volta?'), []);
  const nomes = (t: string) => doTipoPedido(t).filter((q) => q.exato).map((q) => q.query);
  tem(nomes('qual banho para trazer meu amor?').join('|'), 'amor');
  sim(nomes('qual banho para ganhar dinheiro?')[0], /financeira/);
  sim(nomes('uma reza contra inveja')[0], /perigo|mau-olhado/);
  deep(doTipoPedido('meu amor volta?'), []);
});

it('no Ifá, o que o capítulo do odù não traz vem de outra parte do livro, e o convite não se repete', () => {
  const livro = `${DE_TIPOS}\n5. [Casa — Parte I | Ogbè Ensaio (Ogbensaio) › 5. Trabalhos | p. 5]: "• Casa de teste: um coco na porta."`;
  const escrito = '**Os trabalhos de Ogbè Ensaio, como está no livro**\n- **Casa de teste:** um coco na porta.\n\nCONVITE';
  const r = F.completarPedido(escrito, livro, 'Ogbè Ensaio', 'consulte o Ifá para mim: qual banho para o amor?', 'CONVITE');
  tem(r, 'Nos trabalhos do capítulo de Ogbè Ensaio não vem um banho. Em outra parte, o livro traz:\n\n**Banho de ensaio para o amor, com as palavras do livro**');
  igual(String(r.split('CONVITE').length), '2');
  fim(r, 'CONVITE');
  igual(F.completarPedido(escrito, livro, 'Ogbè Ensaio', 'consulte o Ifá para mim sobre amor', 'CONVITE'), escrito);
});

it('o nome citado conta: reza de um orixá não vira reza de outro nome parecido', () => {
  const livro = [
    '1. [Casa — Parte I | Ìká Ògúndá › 1. Reza do odù | p. 1]: "Palavras de teste do odù, ditas de pé, três vezes, com a mão no peito e a porta aberta."',
    '2. [Casa — Parte V | Oríkìs, rezas e cantigas do terreiro › Ògún | p. 2]: "Palavras de teste do orixá, ditas de joelhos, sete vezes, com a mão no chão e a luz acesa."',
    '3. [Casa — Parte IX | Os banhos de ensaio › Banho de ensaio para o amor | p. 3]: "• Ferva pétalas de teste e jogue do pescoço para baixo, numa noite de lua crescente."',
    '4. [Casa — Parte IX | Os banhos de ensaio › Banho de Maria Padilha de ensaio para atrair | p. 4]: "• Ferva rosas de teste e jogue do pescoço para baixo, numa segunda-feira de lua cheia."',
  ].join('\n');
  const pede = (pergunta: string) => F.montarFala('[[LIVRO 1]]', livro, { modo: 'receita', pergunta });
  sim(pede('reza de Ogum'), /^\*\*Ògún, com as palavras do livro\*\*/);
  sim(pede('banho de Maria Padilha para amor'), /^\*\*Banho de Maria Padilha de ensaio/);
  sim(pede('Maria Padilha, qual banho para amor?'), /^\*\*Banho de ensaio para o amor/);
});
