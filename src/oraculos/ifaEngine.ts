import crypto from 'crypto';

/** Os 16 odùs na ordem de Ifá e o sinal de cada um, de cima para baixo (1 = traço simples, 2 = duplo). */
export const IFA_ODUS: ReadonlyArray<{ name: string; marks: readonly [number, number, number, number]; theme: string }> = [
  { name: 'Ogbè', marks: [1, 1, 1, 1], theme: 'luz, começo e caminho que se abre' },
  { name: 'Ọ̀yẹ̀kú', marks: [2, 2, 2, 2], theme: 'fim de ciclo, recolhimento e força dos ancestrais' },
  { name: 'Ìwòrì', marks: [2, 1, 1, 2], theme: 'olhar para dentro, consciência e transformação' },
  { name: 'Òdí', marks: [1, 2, 2, 1], theme: 'firmeza, proteção e renascimento' },
  { name: 'Ìrosùn', marks: [1, 1, 2, 2], theme: 'raiz, herança da família e atenção aos avisos' },
  { name: 'Ọ̀wọ́nrín', marks: [2, 2, 1, 1], theme: 'mudança repentina, virada e jogo de cintura' },
  { name: 'Ọ̀bàrà', marks: [1, 2, 2, 2], theme: 'força da palavra, humildade e riqueza que chega' },
  { name: 'Ọ̀kànràn', marks: [2, 2, 2, 1], theme: 'coração, justiça e recomeço com coragem' },
  { name: 'Ògúndá', marks: [1, 1, 1, 2], theme: 'trabalho, abertura de estrada e fim de obstáculo' },
  { name: 'Ọ̀sá', marks: [2, 1, 1, 1], theme: 'vento forte, mudança grande e proteção na travessia' },
  { name: 'Ìká', marks: [2, 1, 2, 2], theme: 'poder de juntar forças, cuidado com a língua e com a inveja' },
  { name: 'Òtúrúpọ̀n', marks: [2, 2, 1, 2], theme: 'cuidado com o corpo, paciência e criação' },
  { name: 'Òtúrá', marks: [1, 2, 1, 1], theme: 'visão, fé e paz de espírito' },
  { name: 'Ìrẹtẹ̀', marks: [1, 1, 2, 1], theme: 'determinação, disciplina e vitória pela persistência' },
  { name: 'Ọ̀ṣẹ́', marks: [1, 2, 1, 2], theme: 'doçura, abundância e valor próprio' },
  { name: 'Òfún', marks: [2, 1, 2, 1], theme: 'milagre, sabedoria antiga e generosidade' },
];

export interface IfaResult {
  /** Nome completo entre os 256, como nos livros: "Ọ̀yẹ̀kú Ìrosùn", "Òdí Méjì". */
  name: string;
  right: string;
  left: string;
  isMeji: boolean;
  /** Lugar entre as 256 combinações: 1 a 256, perna direita e depois a esquerda. */
  position: number;
  /** Quatro linhas do opelê: [perna esquerda, perna direita]. */
  signal: Array<[string, string]>;
  rightTheme: string;
  leftTheme: string;
}

const mark = (n: number) => (n === 1 ? 'I' : 'II');

export function ifaOdu(rightIndex: number, leftIndex: number): IfaResult {
  const right = IFA_ODUS[rightIndex];
  const left = IFA_ODUS[leftIndex];
  const isMeji = rightIndex === leftIndex;
  return {
    name: isMeji ? (rightIndex === 0 ? 'Èjì Ogbè' : `${right.name} Méjì`) : `${right.name} ${left.name}`,
    right: right.name,
    left: left.name,
    isMeji,
    position: rightIndex * 16 + leftIndex + 1,
    signal: right.marks.map((m, i) => [mark(left.marks[i]), mark(m)]),
    rightTheme: right.theme,
    leftTheme: left.theme,
  };
}

/** Lança o opelê: 8 metades, cada uma aberta ou fechada. Os 256 odùs têm a mesma chance. */
export function throwOpele(): IfaResult {
  const leg = () => {
    const marks = Array.from({ length: 4 }, () => crypto.randomInt(1, 3));
    return IFA_ODUS.findIndex((o) => o.marks.every((m, i) => m === marks[i]));
  };
  return ifaOdu(leg(), leg());
}
