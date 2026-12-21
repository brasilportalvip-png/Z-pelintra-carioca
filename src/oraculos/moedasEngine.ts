import crypto from 'crypto';

export type CoinFace = 'Cara' | 'Coroa';

export interface MoedasResult {
  coins: [CoinFace, CoinFace, CoinFace];
  headsCount: number;
  tailsCount: number;
  patternName: string;
  energy: string;
  advice: string;
  method: 'oraculo_3_moedas';
}

const OUTCOMES: Record<number, { patternName: string; energy: string; advice: string }> = {
  3: {
    patternName: 'Três Caras — Abertura Clara',
    energy: 'Sinal simbólico de movimento favorável, disposição e boas condições para agir.',
    advice: 'Aproveite o embalo com planejamento e não conte vitória antes de consolidar o acordo.',
  },
  2: {
    patternName: 'Duas Caras e Uma Coroa — Sim com Critério',
    energy: 'Tendência positiva, mas existe um detalhe ou cuidado que exige atenção prática.',
    advice: 'Siga adiante ajustando o ponto fraco em vez de ignorar sinais pequenos.',
  },
  1: {
    patternName: 'Uma Cara e Duas Coroas — Pausa e Revisão',
    energy: 'Momento de cautela: ainda há obstáculos ou incertezas que pedem paciência.',
    advice: 'Reavalie expectativas, converse com franqueza e evite decisões irreversíveis agora.',
  },
  0: {
    patternName: 'Três Coroas — Fechamento de Porta / Reavaliação',
    energy: 'Indicação simbólica de freio: insistir do mesmo jeito tende a gerar desgaste.',
    advice: 'Troque a estratégia ou redirecione sua energia para um caminho mais realista.',
  },
};

export function tossThreeCoins(): MoedasResult {
  const coins: [CoinFace, CoinFace, CoinFace] = [
    crypto.randomInt(0, 2) === 1 ? 'Cara' : 'Coroa',
    crypto.randomInt(0, 2) === 1 ? 'Cara' : 'Coroa',
    crypto.randomInt(0, 2) === 1 ? 'Cara' : 'Coroa',
  ];
  const headsCount = coins.filter((c) => c === 'Cara').length;
  const tailsCount = 3 - headsCount;
  const outcome = OUTCOMES[headsCount];

  return {
    coins,
    headsCount,
    tailsCount,
    patternName: outcome.patternName,
    energy: outcome.energy,
    advice: outcome.advice,
    method: 'oraculo_3_moedas',
  };
}
