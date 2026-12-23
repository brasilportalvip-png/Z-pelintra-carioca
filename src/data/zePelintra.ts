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
      'Seja bem-vindo. Puxe a cadeira, que aqui a conversa é franca e respeitosa. O que está tirando o seu sono?',
    ctaLabel: 'Conversar no chat',
    ctaAction: 'chat',
    image: zeSorrindoImg,
  },
  {
    key: 'brinde',
    title: 'Tradição e Respeito',
    subtitle: 'Cultura carioca da Lapa',
    quote:
      'Samba, terno alinhado e respeito na palavra: assim é o malandro de verdade. Se quiser deixar um agrado, a mesa está aberta.',
    ctaLabel: 'Ver os agrados',
    ctaAction: 'livepix',
    image: zeBrindeImg,
  },
  {
    key: 'pensativo',
    title: 'Olho Vivo na Verdade',
    subtitle: 'Reflexão sem bajulação',
    quote:
      'Me diga uma coisa: você quer a verdade ou uma resposta que agrade ao seu coração? São duas coisas bem diferentes.',
    ctaLabel: 'Abrir o jogo',
    ctaAction: 'chat',
    image: zePensativoImg,
  },
  {
    key: 'prospero',
    title: 'Clareza nas Escolhas',
    subtitle: 'Baralho, búzios e caminhos',
    quote:
      'Sorte ajuda, mas é a palavra firme e o pé no chão que sustentam a caminhada. Vamos ver o que a mesa tem para você.',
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
    description: 'Tira-gosto de botequim, para a conversa render.',
    suggestedValue: 'R$ 15',
    category: 'Petisco',
  },
  {
    id: 'charuto_chocolate',
    name: 'Charuto de chocolate',
    description: 'Não faz fumaça e adoça a boca. Um dos preferidos de Seu Zé.',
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
    description: 'Uma rodada no balcão, com samba ao fundo.',
    suggestedValue: 'R$ 50',
    category: 'Cultura',
  },
  {
    id: 'velas_cores',
    name: 'Velas tradicionais (7, 17 ou 21 dias)',
    description: 'Vermelha, preta e branca: as cores da mesa de Seu Zé.',
    suggestedValue: 'R$ 70',
    category: 'Firmeza',
  },
  {
    id: 'apoio_livre',
    name: 'Apoio voluntário de valor livre',
    description: 'Você escolhe o valor. Seu Zé agradece da mesma forma.',
    suggestedValue: 'Livre',
    category: 'Cultura',
  },
];
