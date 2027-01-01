import { expect, it } from 'vitest';
import * as F from '../serverlib/fala.js';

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
