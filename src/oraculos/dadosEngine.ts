import crypto from 'crypto';

export interface DadosResult {
  dice: [number, number, number];
  total: number;
  pattern: string;
  energy: string;
  advice: string;
  method: 'oraculo_3_dados';
}

const DIE_MEANING: Record<number, string> = {
  1: 'Iniciativa individual e foco',
  2: 'Parceria, espera ou decisão compartilhada',
  3: 'Comunicação, encontro e movimento',
  4: 'Estrutura, limites e trabalho sólido',
  5: 'Mudança, imprevisto e adaptação',
  6: 'Colheita, harmonia e responsabilidade',
};

export function rollThreeDice(): DadosResult {
  const d1 = crypto.randomInt(1, 7);
  const d2 = crypto.randomInt(1, 7);
  const d3 = crypto.randomInt(1, 7);
  const dice: [number, number, number] = [d1, d2, d3];
  const sorted = [...dice].sort((a, b) => a - b);
  const total = d1 + d2 + d3;

  let pattern = 'Combinação Aberta';
  if (d1 === d2 && d2 === d3) {
    pattern = `Trinca de ${d1} — Ênfase Forte`;
  } else if (d1 === d2 || d2 === d3 || d1 === d3) {
    pattern = 'Dupla — Atenção Repetida';
  } else if (sorted[1] === sorted[0] + 1 && sorted[2] === sorted[1] + 1) {
    pattern = 'Sequência — Progressão Natural';
  }

  let energy = '';
  let advice = '';

  if (total <= 6) {
    energy = 'Soma baixa (3–6): tempo de base, recolhimento e preparação silenciosa.';
    advice = 'Comece pelo básico. Resolver o pequeno hoje prepara o terreno do grande amanhã.';
  } else if (total <= 10) {
    energy = 'Soma moderada (7–10): processo em construção, pedindo paciência e método.';
    advice = 'Acompanhe o ritmo real da situação e ajuste o plano conforme os fatos aparecem.';
  } else if (total <= 14) {
    energy = 'Soma equilibrada alta (11–14): boas oportunidades ligadas à ação consciente.';
    advice = 'Converse, negocie com clareza e tire ideias do papel sem se dispersar.';
  } else {
    energy = 'Soma elevada (15–18): energia intensa de visibilidade, decisão e virada.';
    advice = 'Mantenha os pés no chão e a palavra firme para sustentar o que conquistar.';
  }

  const dieSummary = dice.map((d, i) => `Dado ${i + 1} (${d}): ${DIE_MEANING[d]}`).join(' | ');

  return {
    dice,
    total,
    pattern,
    energy: `${energy} ${dieSummary}.`,
    advice,
    method: 'oraculo_3_dados',
  };
}
