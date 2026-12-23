import { describe, expect, it } from 'vitest';
import { castThreeCoins, coinsRule, coinsText, hexagramOf, HEXAGRAM_NAMES, type CoinFace } from '../src/oraculos/moedasEngine.js';
import { diceText, DICE_TABLE, readDice, rollThreeDice } from '../src/oraculos/dadosEngine.js';
import { oracleBookQuestions } from '../serverlib/services/bookContextService.js';

/** Força os seis lançamentos pelos valores (6, 7, 8 ou 9). */
const jogar = (...valores: number[]) => {
  const faces = valores.flatMap((v) => [0, 1, 2].map((i): CoinFace => (i < v - 6 ? 'Cara' : 'Coroa')));
  return castThreeCoins(() => faces.shift()!);
};

describe('As três moedas, seis vezes, como o livro ensina', () => {
  it('as 64 combinações dão os 64 hexagramas, sem repetir', () => {
    const todos = Array.from({ length: 64 }, (_, n) => hexagramOf([0, 1, 2, 3, 4, 5].map((b) => Boolean(n & (1 << b)))).number);
    expect(new Set(todos).size).toBe(64);
    expect(Math.min(...todos)).toBe(1);
    expect(Math.max(...todos)).toBe(64);
    expect(HEXAGRAM_NAMES.filter(Boolean)).toHaveLength(64);
  });
  it('a primeira linha é a de baixo', () => {
    expect(jogar(7, 7, 7, 8, 8, 8).hexagram).toMatchObject({ number: 11, name: 'A Paz', below: 'Céu', above: 'Terra' });
    expect(jogar(8, 8, 8, 7, 7, 7).hexagram.number).toBe(12);
  });
  it('6 e 9 mudam e formam o segundo hexagrama; 7 e 8 não', () => {
    expect(jogar(7, 7, 7, 7, 7, 7)).toMatchObject({ changing: [], second: null });
    expect(jogar(9, 7, 7, 7, 7, 7)).toMatchObject({ hexagram: { number: 1 }, changing: [1], second: { number: 44 } });
    expect(jogar(6, 6, 6, 6, 6, 6)).toMatchObject({ hexagram: { number: 2 }, second: { number: 1 } });
    expect(coinsRule(jogar(7, 9, 7, 7, 9, 7))).toContain('peso maior na de cima (5)');
    expect(coinsRule(jogar(9, 9, 9, 9, 9, 9))).toContain('todas as linhas mudando');
  });
  it('sorteio real: três moedas por lançamento e soma certa', () => {
    for (let n = 0; n < 200; n++) {
      const j = castThreeCoins();
      expect(j.throws).toHaveLength(6);
      for (const t of j.throws) expect(t.value).toBe(6 + t.coins.filter((c) => c === 'Cara').length);
    }
  });
  it('as frases das linhas só são buscadas quando há mutação', () => {
    const buscas = (j: any) => oracleBookQuestions({ moedas: j } as any, '').map((q) => q.query).join('\n');
    expect(buscas(jogar(7, 7, 7, 8, 8, 8))).not.toContain('As frases das seis linhas');
    expect(buscas(jogar(9, 7, 7, 8, 8, 8))).toContain('As frases das seis linhas de cada hexagrama 11.');
  });
  it('o histórico antigo, de uma jogada, ainda abre', () => {
    expect(coinsText({ coins: ['Cara', 'Coroa', 'Cara'], patternName: 'x' })).toContain('Cara, Coroa, Cara');
  });
});

describe('Os três dados pela tabela antiga', () => {
  it('toda soma de 3 a 18 tem sentido', () => {
    for (let n = 3; n <= 18; n++) expect(DICE_TABLE[n]).toBeTruthy();
    for (let n = 0; n < 200; n++) { const j = rollThreeDice(); expect(j.meaning).toBe(DICE_TABLE[j.dice[0] + j.dice[1] + j.dice[2]]); }
  });
  it('número repetido traz notícia de longe, e a soma 11 é aviso', () => {
    expect(readDice([1, 2, 3]).repeated).toBeNull();
    expect(diceText({ dice: [2, 5, 2] })).toContain('notícia de longe');
    expect(diceText({ dice: [1, 4, 6] })).toContain('aviso, não sentença');
  });
});
