import zeBgImg from '../assets/images/ze_bg_1797865649974.jpg';
import zeLogoImg from '../assets/images/ze_logo_1797865649480.jpg';
import zeSorrindoImg from '../assets/images/ze_sorrindo_1797865650748.jpg';
import zeBrindeImg from '../assets/images/ze_brinde_1797865652488.jpg';
import zePensativoImg from '../assets/images/ze_pensativo_1797865651620.jpg';
import zeProsperoImg from '../assets/images/ze_prospero_1797865651920.jpg';

export const LIVEPIX_URL = 'https://livepix.gg/portalvipbrasil';

export const SERVICE_NOTICE =
  'Entretenimento e orientação espiritual com atendimento automático. Não substitui aconselhamento médico, psicológico, jurídico ou financeiro, nem garante resultados.';

export const VOLUNTARY_AGRADO_NOTICE =
  'O apoio via LivePix é 100% voluntário e opcional. Não bloqueia consultas, não substitui créditos e não garante resultados espirituais, proteção ou retornos.';

export const ZE_IMAGES = {
  bg: zeBgImg,
  logo: zeLogoImg,
  sorrindo: zeSorrindoImg,
  brinde: zeBrindeImg,
  pensativo: zePensativoImg,
  prospero: zeProsperoImg,
} as const;

export type ZeEmotionKey = 'sorrindo' | 'brinde' | 'pensativo' | 'prospero';

export interface ZeEmotionScene {
  key: ZeEmotionKey;
  title: string;
  subtitle: string;
  quote: string;
  ctaLabel: string;
  ctaAction: 'livepix' | 'chat';
  image: string;
}

export const ZE_HERO_MOODS: ZeEmotionScene[] = [
  {
    key: 'sorrindo',
    title: 'Salve a Boa Conversa',
    subtitle: 'Boas-vindas da Lapa',
    quote:
      'Coé, chega mais! Puxa a cadeira que aqui o papo é reto e na moral. Me conta: o que tá tirando teu sono?',
    ctaLabel: 'Conversar no chat',
    ctaAction: 'chat',
    image: zeSorrindoImg,
  },
  {
    key: 'brinde',
    title: 'Tradição e Respeito',
    subtitle: 'Cultura carioca da Lapa',
    quote:
      'Samba, beca alinhada e respeito na palavra: malandro raiz é isso aí. E se tu quiser deixar um agrado, a mesa tá aberta, sem obrigação.',
    ctaLabel: 'Ver os agrados',
    ctaAction: 'livepix',
    image: zeBrindeImg,
  },
  {
    key: 'pensativo',
    title: 'Olho Vivo na Verdade',
    subtitle: 'Reflexão sem bajulação',
    quote:
      'Ô minha filha, ô parceiro: tu quer a verdade ou quer ouvir caô bonito? Porque são duas coisas bem diferentes, tá ligado?',
    ctaLabel: 'Abrir o jogo',
    ctaAction: 'chat',
    image: zePensativoImg,
  },
  {
    key: 'prospero',
    title: 'Clareza nas Escolhas',
    subtitle: 'Baralho, búzios e caminhos',
    quote:
      'Sorte ajuda, mermão, mas palavra firme e pé no chão é que seguram a onda. Bora ver o que tem na mesa pra tu.',
    ctaLabel: 'Consultar oráculos',
    ctaAction: 'chat',
    image: zeProsperoImg,
  },
];

export interface ZeAgradoOption {
  id: string;
  name: string;
  description: string;
  suggestedValue: string;
  category: 'Cultura' | 'Petisco' | 'Firmeza' | 'Tradição';
}

export const ZE_AGRADOS_LIST: ZeAgradoOption[] = [
  {
    id: 'cafe_amendoim',
    name: 'Amendoim e petisco de boteco',
    description: 'Tira-gosto de botequim, pra prosa render até o sol raiar.',
    suggestedValue: 'R$ 15',
    category: 'Petisco',
  },
  {
    id: 'charuto_chocolate',
    name: 'Charuto de chocolate',
    description: 'Não faz fumaça e adoça a boca. O Zé se amarra.',
    suggestedValue: 'R$ 25',
    category: 'Tradição',
  },
  {
    id: 'petisco_calabresa',
    name: 'Porção de calabresa acebolada',
    description: 'Saindo da chapa, com cebola, azeitona e limão do lado.',
    suggestedValue: 'R$ 40',
    category: 'Petisco',
  },
  {
    id: 'brinde_lapa',
    name: 'Brinde da Lapa',
    description: 'Uma rodada no balcão, com samba no fundo e copo pra cima.',
    suggestedValue: 'R$ 50',
    category: 'Cultura',
  },
  {
    id: 'velas_cores',
    name: 'Velas tradicionais (7, 17 ou 21 dias)',
    description: 'Vermelha, preta e branca: as cores da mesa do Zé.',
    suggestedValue: 'R$ 70',
    category: 'Firmeza',
  },
  {
    id: 'apoio_livre',
    name: 'Apoio voluntário de valor livre',
    description: 'Tu escolhe quanto. Dois ou vinte, o Zé agradece igual.',
    suggestedValue: 'Livre',
    category: 'Cultura',
  },
];
