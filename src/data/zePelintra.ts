import zeBgImg from '../assets/images/ze_bg_1797865649974.jpg';
import zeLogoImg from '../assets/images/ze_logo_1797865649480.jpg';
import zeSorrindoImg from '../assets/images/ze_sorrindo_1797865650748.jpg';
import zeBrindeImg from '../assets/images/ze_brinde_1797865652488.jpg';
import zePensativoImg from '../assets/images/ze_pensativo_1797865651620.jpg';
import zeProsperoImg from '../assets/images/ze_prospero_1797865651920.jpg';

export const LIVEPIX_URL = 'https://livepix.gg/portalvipbrasil';

export const AI_TRANSPARENCY_NOTICE =
  'Experiência digital de entretenimento e orientação espiritual baseada em IA. Não substitui aconselhamento médico, psicológico, jurídico ou financeiro, nem garante resultados.';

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
      'Chega mais, senta aqui na mesa que o papo é reto e com respeito. Me conta: o que está tirando o teu sono hoje?',
    ctaLabel: 'Conversar no chat',
    ctaAction: 'chat',
    image: zeSorrindoImg,
  },
  {
    key: 'brinde',
    title: 'Tradição e Respeito',
    subtitle: 'Cultura carioca da Lapa',
    quote:
      'Samba, respeito, elegância e boa conversa fazem parte da tradição. Se quiser apoiar este projeto de forma voluntária, a mesa está aberta.',
    ctaLabel: 'Conhecer agrados opcionais',
    ctaAction: 'livepix',
    image: zeBrindeImg,
  },
  {
    key: 'pensativo',
    title: 'Olho Vivo na Verdade',
    subtitle: 'Reflexão sem bajulação',
    quote:
      'Ô minha filha, meu parceiro: você quer enxergar a realidade ou só ouvir o que agrada ao coração? Porque são duas coisas bem diferentes.',
    ctaLabel: 'Abrir o jogo',
    ctaAction: 'chat',
    image: zePensativoImg,
  },
  {
    key: 'prospero',
    title: 'Clareza nas Escolhas',
    subtitle: 'Baralho, búzios e caminhos',
    quote:
      'Sorte ajuda, mas postura, palavra firme e planejamento fazem toda diferença. Vamos olhar as possibilidades com os pés no chão.',
    ctaLabel: 'Consultar oráculos',
    ctaAction: 'chat',
    image: zeProsperoImg,
  },
];

export const ZE_POPUP_MOMENTS: ZeEmotionScene[] = [
  {
    key: 'pensativo',
    title: 'Pergunta para Refletir',
    subtitle: 'Reflexão da mesa',
    quote:
      'Você quer conhecer a verdade ou está procurando uma resposta que apenas agrade ao seu coração? Porque são duas coisas diferentes.',
    ctaLabel: 'Conversar no chat',
    ctaAction: 'chat',
    image: zePensativoImg,
  },
  {
    key: 'sorrindo',
    title: 'Papo Reto e Elegante',
    subtitle: 'Zé Pelintra Carioca',
    quote:
      'Na tradição da Lapa, respeito e bom humor abrem qualquer conversa. Respire fundo e veja a situação com mais leveza e clareza.',
    ctaLabel: 'Ir para o chat',
    ctaAction: 'chat',
    image: zeSorrindoImg,
  },
  {
    key: 'brinde',
    title: 'Apoie se Quiser',
    subtitle: 'Agrado voluntário (opcional)',
    quote:
      'Este portal é mantido com carinho. Se você curte o projeto e quiser mandar um apoio voluntário simbólico, o LivePix está disponível — sem obrigação nenhuma.',
    ctaLabel: 'Ver agrado opcional',
    ctaAction: 'livepix',
    image: zeBrindeImg,
  },
  {
    key: 'prospero',
    title: 'Pés no Chão, Cabeça Erguida',
    subtitle: 'Direcionamento prático',
    quote:
      'Antes de perguntar se o vento vai mudar, vale pensar: que passo concreto você pode dar hoje para cuidar da sua própria caminhada?',
    ctaLabel: 'Abrir o chat',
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
    description: 'Representação simbólica da descontração tradicional da boemia carioca.',
    suggestedValue: 'R$ 15',
    category: 'Petisco',
  },
  {
    id: 'charuto_chocolate',
    name: 'Charuto de chocolate (simbólico)',
    description: 'Apoio voluntário simbólico ao projeto, inspirado no ícone clássico da persona.',
    suggestedValue: 'R$ 25',
    category: 'Tradição',
  },
  {
    id: 'petisco_calabresa',
    name: 'Porção de calabresa acebolada',
    description: 'Referência cultural aos tradicionais petiscos com cebola, alface, azeitona e limão.',
    suggestedValue: 'R$ 40',
    category: 'Petisco',
  },
  {
    id: 'brinde_lapa',
    name: 'Brinde simbólico da Lapa',
    description: 'Contribuição opcional inspirada no samba, na música e na hospitalidade carioca.',
    suggestedValue: 'R$ 50',
    category: 'Cultura',
  },
  {
    id: 'velas_cores',
    name: 'Velas tradicionais (7, 17 ou 21 dias)',
    description: 'Referência simbólica às cores vermelha, preta e branca presentes na mesa cultural.',
    suggestedValue: 'R$ 70',
    category: 'Firmeza',
  },
  {
    id: 'apoio_livre',
    name: 'Apoio voluntário de valor livre',
    description: 'Contribua com qualquer valor apenas se desejar apoiar a manutenção digital do portal.',
    suggestedValue: 'Livre',
    category: 'Cultura',
  },
];
