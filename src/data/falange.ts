/**
 * Quem está no livro da casa. Aqui ficam só os nomes e onde procurar: o texto
 * vem do Cérebro (Parte III), porque o livro não pode ir para o GitHub.
 */
export type FalangeGroup = 'malandragem' | 'pombagira' | 'exu' | 'cigano';

export interface FalangeEntry {
  name: string;
  group: FalangeGroup;
  /** Número em "As 81 oferendas". */
  offering?: number;
  /** Segunda oferenda da mesma entidade na lista. */
  secondOffering?: number;
  /** Começo da linha na tabela dos assentamentos. */
  seat?: string;
  /** Nome da linha nas tabelas de pontos cantados. */
  points?: string[];
  /** Nome da linha nas falanges de cada orixá. */
  phalanx?: string;
  /** Trabalhos do livro que levam o nome da entidade. */
  works?: string[];
  /** Outros nomes que a pessoa pode digitar na busca. */
  search?: string;
}

const M = 'malandragem' as const;
const P = 'pombagira' as const;
const E = 'exu' as const;
const C = 'cigano' as const;

export const FALANGE: FalangeEntry[] = [
  { name: 'Zé Pelintra', group: M, offering: 48, works: ['Dominação na garrafa com Zé Pelintra', 'Magia com Zé Pelintra, para atração de sexo', 'Axé para Exu Zé Pelintra, para trazer sorte e prosperidade'], search: 'Seu Zé Zé da Lapa Zé da Mangueira Zé de Santa Teresa malandro carioca' },
  { name: 'Exu Malandro', group: M, offering: 39, seat: 'Exu Malandro', search: 'malandragem' },

  { name: 'Maria Padilha Rainha das 7 Encruzilhadas', group: P, offering: 65, seat: 'Maria Padilha da', points: ['Maria Padilha'], phalanx: 'As Maria Padilha', works: ['Amarração para Maria Padilha das Sete Encruzilhadas', 'Oferenda a Maria Padilha da Encruzilhada (a cesta)', 'Oração a Maria Padilha', 'Banho de Maria Padilha das Sete Encruzilhadas para tirar olho gordo, inveja, quebranto ou demanda'], search: 'Sete Encruzilhadas da Encruza' },
  { name: 'Maria Padilha', group: P, offering: 13, points: ['Maria Padilha'], phalanx: 'As Maria Padilha', works: ['Para Maria Padilha trazer de volta a pessoa amada', 'Banho para Maria Padilha trazer quem você deseja', 'Outro banho para Maria Padilha trazer de volta um amor', 'Banho de amarração com Dona Maria Padilha', 'Para Maria Padilha fazer o seu amor ficar cada dia mais apaixonado', 'Pedidos a Maria Padilha para atrair o amor e olhares especiais', 'Pedidos a Maria Padilha para atrair o amor e olhares especiais (conclusão)', 'Magia com Maria Padilha, para o amor', 'Arranjar namorado, com Maria Padilha', 'Para Maria Padilha realizar qualquer pedido', 'Feitiços de amor', 'Feitiços de atração', 'Obrigação a Maria Padilha para abrir caminhos', 'Oração a Maria Padilha', 'Banho de Maria Padilha para fartura e prosperidade', 'Pedido a Maria Padilha para ter sucesso no negócio, no trabalho ou nas vendas'] },
  { name: 'Maria Padilha das Almas', group: P, offering: 64, seat: 'Maria Padilha das', points: ['Maria Padilha das Almas'], works: ['Amor vodu com Maria Padilha das Almas', 'Vela de amarração com Dona Maria Padilha das Almas', 'Dominação com coração de bananeira com Dona Maria Padilha das Almas', 'Banho de Maria Padilha das Almas para atrair homens'] },
  { name: 'Maria Mulambo', group: P, offering: 14, points: ['Maria Mulambo'], phalanx: 'As Maria Mulambo' },
  { name: 'Maria Mulambo das Almas', group: P, offering: 69 },
  { name: 'Maria Mulambo da Figueira', group: P, points: ['Maria Mulambo da Figueira'] },
  { name: 'Maria Quitéria', group: P, offering: 75, works: ['Axé para Maria Quitéria unir casal'] },
  { name: 'Maria Farrapo', group: P, offering: 68, seat: 'Maria Farrapo', phalanx: 'As Maria Farrapo' },
  { name: 'Maria Alice', group: P, offering: 74 },
  { name: 'Rainha das Sete Encruzilhadas', group: P, offering: 15, points: ['Pombagira das Sete Encruzilhadas'], works: ['48. Amarração (com Pombagira Rainha das Sete Encruzilhadas)', 'Magia com Pombagira Sete Encruzilhadas, para atrair homens'], search: '7 Encruzilhadas' },
  { name: 'Pombagira Rainha', group: P, points: ['Pombagira Rainha'], phalanx: 'As Rainhas', works: ['Axé para Exu Rei e Pombagira Rainha, abertura de caminhos', 'Axé para Exu Sete Cruzeiros e Pombagira Rainha desfazerem feitiço'] },
  { name: 'Pombo Gira Rosa Caveira', group: P, search: 'Pombagira' },
  { name: 'Rosa Vermelha', group: P, offering: 18, phalanx: 'As Rosa Vermelha', works: ['49. Amarração (com Pombagira Rosa Vermelha)'] },
  { name: 'Rosa Amarela', group: P, offering: 73 },
  { name: 'Rosa Dália', group: P, offering: 81 },
  { name: 'Rosa Negra', group: P, phalanx: 'As Rosa Negra' },
  { name: 'Pombo Gira Dama da Noite', group: P, offering: 17, search: 'Pombagira' },
  { name: 'Pombo Gira das Sete Saias', group: P, offering: 16, works: ['46. Amarração (com Pombagira Sete Saias)', 'Magia com Pombagira Sete Saias, para atrair homem'], search: 'Pombagira 7 Saias' },
  { name: 'Pombo Gira da Figueira', group: P, search: 'Pombagira' },
  { name: 'Pombagira Menina', group: P, offering: 19, works: ['Magia com Pombagira Menina, para atração de sexo'] },
  { name: 'Pombagira Baronesa', group: P, offering: 62, seat: 'Pombagira Baronesa' },
  { name: 'Pombagira da Estrada', group: P, offering: 63, seat: 'Pombagira da Estrada' },
  { name: 'Pombagira Casamenteira', group: P, offering: 66, seat: 'Pombagira — terra' },
  { name: 'Pombagira Mironguera', group: P, offering: 67, works: ['Amarração com Dona Maria Padilha Mirongueira'], search: 'Mirongueira' },
  { name: 'Pombagira Sete Calungas', group: P, offering: 70, seat: 'Pombagira 7 Calungas', search: '7 Calungas' },
  { name: 'Pombagira do Cemitério', group: P, offering: 71, secondOffering: 77 },
  { name: 'Pombagira do Amor', group: P, offering: 72, works: ['Amarração forte para Pombagira', 'Amarração com coração bovino para Pombagira', 'Axé de união para Exu e Pombagira'] },
  { name: 'Pombagira do Cruzeiro', group: P, offering: 76 },
  { name: 'Pombagira das Matas', group: P, offering: 78 },
  { name: 'Pombagira da Praia', group: P, offering: 79, works: ['Axé para Pombagira da Praia, para união', 'Axé para Pombagira da Praia, harmonia no amor', 'Mesa para Exu Maré e Pombagira da Praia, para prosperidade e resolver problemas'] },
  { name: 'Pombagira do Cabaré', group: P, offering: 80, works: ['Ebó para amarração com Padilha do Cabaré', 'Banho para brilhar no carnaval, ensinado por Dona Maria Padilha do Cabaré', 'Banho de Maria Padilha do Cabaré para se livrar de inimigos'] },
  { name: 'Pombagira Girê', group: P, points: ['Pombagira Girê (Cacurucai)'] },

  { name: 'Pombo Gira Cigana', group: C, offering: 20, points: ['Pombagira Cigana'], phalanx: 'As ciganas', works: ['Amarração para a Cigana: “união e amor”', '47. Amarração (com Pombagira Cigana)', '45. Feitiço para união de casal (com Pombagira Cigana)', 'Magia com Pombagira Cigana, para atração de amor', 'Balaio de Pombagira Cigana', 'Para a Cigana ajudar a sair um casamento'], search: 'Pombagira Cigana' },
  { name: 'Exu Cigano', group: C, offering: 41, phalanx: 'Os ciganos' },
  { name: 'Cigana do Pandeiro', group: C, points: ['Cigana do Pandeiro'] },
  { name: 'Cigana Maria Madalena', group: C, points: ['Cigana Maria Madalena'] },
  { name: 'Cigana das Rosas', group: C, points: ['Cigana das Rosas'] },
  { name: 'Cigana Salamanda', group: C, points: ['Cigana Salamanda'] },
  { name: 'Povo Cigano', group: C, points: ['Povo cigano (Harribá!)'], works: ['Axé cigano para união de casal', 'Axé para os Ciganos da Estrada, para proteção e harmonia'] },

  { name: 'Tranca-Rua', group: E, offering: 1, points: ['Tranca-Rua'], works: ['Dominação na força de Tranca-Rua', 'Magia com Exu Tranca-Rua de Embaré, para atração de mulheres', 'Exu Tranca-Rua (os cadeados)', '3. Para abrir os caminhos (com Exu Tranca-Rua)'], search: 'Exu Tranca Rua Tranca Ruas' },
  { name: 'Tranca-Rua das Almas', group: E, offering: 32, seat: 'Exu Tranca-Rua das', works: ['Oferenda a Exu Tranca-Rua das Almas para abrir caminhos', 'Axé para Tranca-Rua das Almas', 'Axé de Tranca-Rua das Almas para o andamento de processo'], search: 'Exu Tranca Rua Tranca Ruas' },
  { name: 'Tranca-Rua das Sete Encruzilhadas', group: E, offering: 33, seat: 'Exu Tranca-Rua da', search: 'Exu Tranca Rua Tranca Ruas 7' },
  { name: 'Destranca-Rua', group: E, points: ['Destranca-Rua (Bará da Rua)'], search: 'Exu Bará da Rua' },
  { name: 'Destranca-Tudo', group: E, offering: 28, seat: 'Exu Destranca Tudo', search: 'Exu' },
  { name: 'Sete Encruzilhadas', group: E, offering: 12, points: ['Sete Encruzilhadas'], works: ['Magia com Exu Sete Encruzilhadas, para atrair mulheres'], search: 'Exu 7' },
  { name: 'Exu Rei', group: E, offering: 60, seat: 'Exu Rei', points: ['Exu Rei'], works: ['Axé para Exu Rei e Pombagira Rainha, abertura de caminhos', 'Abrir caminho com o Exu Rei das Sete Encruzilhadas'] },
  { name: 'Marabô', group: E, offering: 7, points: ['Marabô'], works: ['Axé para Exu Marabô, para movimento'], search: 'Exu Marabo' },
  { name: 'Tiriri', group: E, offering: 34, seat: 'Exu Tiriri', points: ['Tiriri (Tiriri Lanã)'], works: ['Magia com Exu Tiriri, para atrair mulheres bonitas', 'Oferenda a Exu Tiriri'], search: 'Exu Lanã' },
  { name: 'Veludo', group: E, offering: 8, points: ['Veludo'], works: ['Dominação forte no poder de Exu Veludo', 'Magia com Exu Veludo, para atração de mulher'], search: 'Exu' },
  { name: 'Exu Caveira', group: E, offering: 11, points: ['Exu Caveira, Tatá Caveira'], works: ['Axé para Exu Caveira, para limpeza de corpo'], search: 'Tatá Caveira' },
  { name: 'João Caveira', group: E, offering: 56, seat: 'Exu João Caveira', points: ['João Caveira'], works: ['Para pedir o impossível a Exu João Caveira'], search: 'Exu' },
  { name: 'Sete Caveiras', group: E, offering: 46, points: ['Seu Sete (Sete Caveiras)'], search: 'Exu Seu Sete 7' },
  { name: 'Gira-Mundo', group: E, offering: 9, points: ['Gira-Mundo'], search: 'Exu' },
  { name: 'Vira-Mundo', group: E, points: ['Vira-Mundo'], search: 'Exu' },
  { name: 'Capa Preta', group: E, offering: 6, search: 'Exu' },
  { name: 'Sete Capas', group: E, offering: 37, search: 'Exu 7' },
  { name: 'Meia-Noite', group: E, offering: 53, seat: 'Exu Meia-Noite', works: ['Para Exu Meia-Noite afastar as perseguições'], search: 'Exu Meia Noite' },
  { name: 'Exu do Lodo', group: E, offering: 10, points: ['Exu do Lodo'] },
  { name: 'Exu Mirim', group: E, offering: 27, seat: 'Exu Mirim', points: ['Exu Mirim'], works: ['Abertura de caminhos para Exu Mirim'] },
  { name: 'Exu Mangueira', group: E, offering: 58, seat: 'Exu Mangueira' },
  { name: 'Exu Bananeira', group: E, offering: 57, seat: 'Exu Bananeira' },
  { name: 'Exu Morcego', group: E, offering: 22, seat: 'Exu Morcego' },
  { name: 'Exu Matança', group: E, offering: 23, seat: 'Exu Matança' },
  { name: 'Exu Brasa', group: E, offering: 26, seat: 'Exu Brasa' },
  { name: 'Exu Gato', group: E, offering: 54, seat: 'Exu Gato' },
  { name: 'Exu Cobra', group: E, offering: 49, seat: 'Exu Cobra' },
  { name: 'Exu Cainana', group: E, offering: 50, seat: 'Exu Cainana' },
  { name: 'Exu Toquinho', group: E, offering: 61, seat: 'Exu Toquinho' },
  { name: 'Exu Mulambo', group: E, offering: 51, seat: 'Exu Mulambo' },
  { name: 'Sete Facadas', group: E, offering: 24, seat: 'Exu 7 Facadas', search: 'Exu 7' },
  { name: 'Sete Gargalhadas', group: E, offering: 55, seat: 'Exu 7 Gargalhadas', search: 'Exu 7' },
  { name: 'Sete Chaves', group: E, offering: 25, search: 'Exu 7' },
  { name: 'Sete Folhas', group: E, offering: 35, search: 'Exu 7' },
  { name: 'Sete Catacumbas', group: E, offering: 42, search: 'Exu 7' },
  { name: 'Exu Ganga', group: E, offering: 2, points: ['Exu Ganga'] },
  { name: 'Tronqueira', group: E, offering: 3, search: 'Exu' },
  { name: 'Exu Comércio', group: E, offering: 4 },
  { name: 'Chama-Dinheiro', group: E, offering: 5, works: ['5. Para trazer dinheiro (com Exu Chama-Dinheiro)'], search: 'Exu' },
  { name: 'Exu do Ouro', group: E, offering: 21 },
  { name: 'Exu Pimenta', group: E, offering: 29 },
  { name: 'Ventania', group: E, offering: 30, search: 'Exu' },
  { name: 'Exu do Coco', group: E, offering: 31 },
  { name: 'Quebra-Galho', group: E, offering: 36, search: 'Exu' },
  { name: 'Exu Ọmọlú', group: E, offering: 38, search: 'Exu Omolu Omulu' },
  { name: 'Tira-Teima', group: E, offering: 40, search: 'Exu' },
  { name: 'Exu do Amor', group: E, offering: 43 },
  { name: 'Quebra-Osso', group: E, offering: 44, search: 'Exu' },
  { name: 'Malunguinho', group: E, offering: 45, search: 'Exu' },
  { name: 'Exu Guerreiro', group: E, offering: 47 },
  { name: 'Exu Maré', group: E, offering: 52, points: ['Exu Maré'], works: ['Mesa para Exu Maré e Pombagira da Praia, para prosperidade e resolver problemas'] },
  { name: 'Exu Duas Cabeças', group: E, offering: 59, points: ['Exu de Duas Cabeças'] },
  { name: 'Exu Garra', group: E, seat: 'Exu Garra' },
  { name: 'Calunguinha do Mar', group: E, points: ['Calunguinha do Mar'], search: 'Exu' },
  { name: 'Exu Boiadeiro Katú Mandará', group: E, points: ['Exu Boiadeiro Katú Mandará'] },
];

/** Compara nomes sem ligar para acento, hífen e maiúscula. */
export const plainName = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const findFalange = (name: string): FalangeEntry | undefined => FALANGE.find((e) => plainName(e.name) === plainName(name));

/** O que o livro diz de uma entidade, do jeito que a tela mostra. */
export interface FalangeProfile {
  name: string;
  offering?: string;
  /** Onde entregar e com o que acompanhar. */
  place?: string;
  /** Segunda oferenda, já com o lugar de entrega. */
  second?: string;
  points?: string[];
  phalanx?: string[];
  seat?: string;
  /** A matança do assentamento. */
  slaughter?: string;
  about?: string;
  works?: Array<{ title: string; text: string }>;
}

export interface FalangeBook {
  /** Regras gerais que o livro escreve uma vez só, antes das listas. */
  offeringRule: string;
  seatBase: string;
  pombagiraSeat: string;
  profiles: FalangeProfile[];
}
