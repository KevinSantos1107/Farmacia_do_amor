import type { FeatureKey, LetterDirection, SiteFeatures } from '../../config/siteConfig.schema';
import { MODULE_REGISTRY } from '../../config/modules';

export type BuilderThemeId = 'meteors' | 'hearts' | 'aurora' | 'snow';

export interface BuilderThemePreset {
  id: BuilderThemeId;
  name: string;
  tagline: string;
  primary: string;
  secondary: string;
  accent: string;
  bg: string;
  cardBg: string;
  cardBorder: string;
  gradient: string;
  previewBg: string;
  badge: string;
}

export const BUILDER_THEMES: BuilderThemePreset[] = [
  {
    id: 'meteors',
    name: 'Meteoros',
    tagline: 'Roxo cósmico & estrelas cadentes',
    primary: '#9d4edd',
    secondary: '#e0aaff',
    accent: '#c77dff',
    bg: '#07050f',
    cardBg: 'rgba(20, 12, 38, 0.72)',
    cardBorder: 'rgba(157, 78, 221, 0.42)',
    gradient: 'from-purple-600 via-fuchsia-500 to-indigo-500',
    previewBg: 'radial-gradient(ellipse at 20% 20%, rgba(157,78,221,0.34), transparent 55%), radial-gradient(ellipse at 85% 75%, rgba(79,70,229,0.28), transparent 55%), #05030d',
    badge: 'Mais amado',
  },
  {
    id: 'hearts',
    name: 'Corações',
    tagline: 'Rosa romântico & brilho quente',
    primary: '#ff2d75',
    secondary: '#ffb3cc',
    accent: '#ff70a6',
    bg: '#0b040a',
    cardBg: 'rgba(34, 10, 24, 0.72)',
    cardBorder: 'rgba(255, 45, 117, 0.42)',
    gradient: 'from-rose-500 via-pink-500 to-fuchsia-500',
    previewBg: 'radial-gradient(ellipse at 25% 15%, rgba(255,45,117,0.34), transparent 55%), radial-gradient(ellipse at 80% 80%, rgba(217,70,239,0.22), transparent 55%), #080308',
    badge: 'Clássico',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    tagline: 'Esmeralda boreal & mistério suave',
    primary: '#00d9b8',
    secondary: '#a7ffeb',
    accent: '#38bdf8',
    bg: '#030c0d',
    cardBg: 'rgba(6, 26, 28, 0.72)',
    cardBorder: 'rgba(0, 217, 184, 0.4)',
    gradient: 'from-teal-400 via-emerald-400 to-cyan-500',
    previewBg: 'radial-gradient(ellipse at 20% 25%, rgba(0,217,184,0.28), transparent 55%), radial-gradient(ellipse at 85% 70%, rgba(56,189,248,0.25), transparent 55%), #02080a',
    badge: 'Único',
  },
  {
    id: 'snow',
    name: 'Neve',
    tagline: 'Azul glacial & céu de inverno',
    primary: '#38bdf8',
    secondary: '#bae6fd',
    accent: '#818cf8',
    bg: '#040a14',
    cardBg: 'rgba(10, 22, 42, 0.72)',
    cardBorder: 'rgba(56, 189, 248, 0.42)',
    gradient: 'from-sky-400 via-blue-500 to-indigo-500',
    previewBg: 'radial-gradient(ellipse at 30% 20%, rgba(56,189,248,0.3), transparent 55%), radial-gradient(ellipse at 80% 80%, rgba(129,140,248,0.26), transparent 55%), #030712',
    badge: 'Sereno',
  },
];

export const COVER_PRESETS: Array<{ id: string; label: string; style: string; url?: string }> = [
  {
    id: 'nebula',
    label: 'Galáxia',
    style: 'linear-gradient(135deg, #2e1065 0%, #6d28d9 45%, #ec4899 100%)',
  },
  {
    id: 'sunset',
    label: 'Pôr do Sol',
    style: 'linear-gradient(135deg, #4c0519 0%, #be123c 45%, #fb923c 100%)',
  },
  {
    id: 'ocean',
    label: 'Aurora',
    style: 'linear-gradient(135deg, #042f2e 0%, #0f766e 48%, #38bdf8 100%)',
  },
  {
    id: 'midnight',
    label: 'Noite Estrelada',
    style: 'linear-gradient(135deg, #0f172a 0%, #312e81 50%, #9333ea 100%)',
  },
];

export interface SalesDraft {
  partner1Name: string;
  partner1Gender: 'M' | 'F';
  partner1BirthDate: string;
  partner2Name: string;
  partner2Gender: 'M' | 'F';
  partner2BirthDate: string;
  startDate: string;
  heroSubtitle: string;
  menuTitle: string;
  themeId: BuilderThemeId;
  coverPresetId: string;
  customCoverDataUrl: string;
  letterDirection: LetterDirection;
  letterClosing: string;
  letterBody: string;
  loveMessagesTitle: string;
  loveMessageSample: string;
  acrosticWord: string;
  ownerEmail: string;
  features: SiteFeatures;
}

export const DEFAULT_SALES_DRAFT: SalesDraft = {
  partner1Name: '',
  partner1Gender: 'M',
  partner1BirthDate: '',
  partner2Name: '',
  partner2Gender: 'F',
  partner2BirthDate: '',
  startDate: '2024-06-12',
  heroSubtitle: 'Você é o melhor capítulo da minha vida',
  menuTitle: '',
  themeId: 'meteors',
  coverPresetId: 'nebula',
  customCoverDataUrl: '',
  letterDirection: 'p1-to-p2',
  letterClosing: 'Com todo meu amor,',
  letterBody:
    'Entre tantas pessoas no mundo, foi você quem fez meu coração encontrar um lugar para chamar de lar. Cada risada, cada mensagem e cada momento ao seu lado virou a minha lembrança favorita.',
  loveMessagesTitle: 'Para o Amor da Minha Vida',
  loveMessageSample:
    'Se eu tivesse que escolher entre todos os caminhos do mundo, escolheria todos os que me levam até você.',
  acrosticWord: 'AMOR',
  ownerEmail: '',
  features: {
    enableTimeline: true,
    enableGames: true,
    enableMusic: true,
    enableAlbum: true,
    enableLetter: true,
    enableCountdown: true,
    enableAcrostic: true,
    enableLoveMessages: true,
    enableMilestones: true,
    enableStarMap: true,
    enableRetrospective: true,
    enableDevotional: false,
    enableRoulette: true,
    enableQuiz: true,
    enableWordGame: true,
    enableWordDuel: true,
    enableMemoryGame: true,
    enableSnake: true,
    enableSync: true,
    enableUltimateTicTacToe: true,
    enableThemes: true,
    enablePrivateAccess: true,
    enableAiFeatures: true,
  },
};

export interface BuilderStepDef {
  id: number;
  shortLabel: string;
  title: string;
  subtitle: string;
  previewFocus: string;
}

export const BUILDER_STEPS: BuilderStepDef[] = [
  {
    id: 1,
    shortLabel: 'Casal',
    title: 'Conte quem são vocês',
    subtitle: 'Os nomes e a data já aparecem ao vivo no preview ao lado.',
    previewFocus: 'hero',
  },
  {
    id: 2,
    shortLabel: 'Visual',
    title: 'Escolha a atmosfera',
    subtitle: 'Selecione o tema animado e a capa que combinam com a história de vocês.',
    previewFocus: 'letter',
  },
  {
    id: 3,
    shortLabel: 'Carta',
    title: 'Escreva com o coração',
    subtitle: 'Personalize a carta, frases de carinho e o acróstico do casal.',
    previewFocus: 'letter',
  },
  {
    id: 4,
    shortLabel: 'Módulos',
    title: 'Monte cada capítulo',
    subtitle: 'Ative só as seções e experiências que vocês querem no site.',
    previewFocus: 'sections',
  },
  {
    id: 5,
    shortLabel: 'Jogos',
    title: 'Jogos, IA & Privacidade',
    subtitle: 'Escolha os jogos do casal, acesso por link mágico e seu e-mail do painel.',
    previewFocus: 'games',
  },
  {
    id: 6,
    shortLabel: 'Planos',
    title: 'Seu site está pronto!',
    subtitle: 'Escolha o plano ideal para publicar e receber o acesso exclusivo.',
    previewFocus: 'hero',
  },
];

export type PlanId = 'essencial' | 'completo' | 'eterno';

export interface SalesPlan {
  id: PlanId;
  name: string;
  badge?: string;
  tagline: string;
  pricePix: number;
  oldPrice: number;
  installments: string;
  billingLabel: string;
  highlighted?: boolean;
  highlights: string[];
  includesExperiences: boolean;
  includesGames: boolean;
  includesAi: boolean;
  includesPrivateAccess: boolean;
}

export const SALES_PLANS: SalesPlan[] = [
  {
    id: 'essencial',
    name: 'Essencial',
    tagline: 'Para emocionar com elegância e simplicidade.',
    pricePix: 49,
    oldPrice: 79,
    installments: 'ou 3x de R$ 17,90',
    billingLabel: 'pagamento único',
    highlights: [
      'Capa, Carta de Amor & Contador ao vivo',
      'Álbum de fotos & Player de músicas',
      'Acróstico & Mensagens românticas',
      'Linha do Tempo (Nossa História)',
      'Painel Admin exclusivo com seu e-mail',
    ],
    includesExperiences: false,
    includesGames: false,
    includesAi: false,
    includesPrivateAccess: false,
  },
  {
    id: 'completo',
    name: 'Universo do Casal',
    badge: 'Mais escolhido',
    tagline: 'A experiência interativa completa com jogos em tempo real.',
    pricePix: 89,
    oldPrice: 149,
    installments: 'ou 6x de R$ 16,50',
    billingLabel: 'pagamento único',
    highlighted: true,
    highlights: [
      'Tudo do plano Essencial',
      'Mapa das Estrelas & Universo de Marcos',
      'Retrospectiva animada estilo stories',
      'Todos os 7 jogos do casal (inclui tempo real)',
      '4 temas animados + Roleta de Perguntas',
      'Acesso privado por link mágico (token)',
    ],
    includesExperiences: true,
    includesGames: true,
    includesAi: false,
    includesPrivateAccess: true,
  },
  {
    id: 'eterno',
    name: 'Eterno + IA',
    badge: 'VIP',
    tagline: 'Tudo liberado + Inteligência Artificial personalizada.',
    pricePix: 129,
    oldPrice: 199,
    installments: 'ou 6x de R$ 23,90',
    billingLabel: 'pagamento único',
    highlights: [
      'Tudo do plano Universo do Casal',
      'Quiz inteligente gerado por IA (Gemini)',
      'Devocional do Casal com reflexões por IA',
      'Domínio personalizado & QR Code premium',
      'Suporte prioritário na configuração',
      'Atualizações futuras incluídas',
    ],
    includesExperiences: true,
    includesGames: true,
    includesAi: true,
    includesPrivateAccess: true,
  },
];

export function getRecommendedPlanId(features: SiteFeatures): PlanId {
  if (features.enableAiFeatures || features.enableDevotional) {
    return 'eterno';
  }
  const hasGames =
    features.enableGames &&
    Boolean(
      features.enableQuiz ||
        features.enableWordGame ||
        features.enableWordDuel ||
        features.enableMemoryGame ||
        features.enableSnake ||
        features.enableSync ||
        features.enableUltimateTicTacToe
    );
  const hasExperiences = Boolean(
    features.enableStarMap ||
      features.enableMilestones ||
      features.enableRetrospective ||
      features.enableRoulette
  );
  if (hasGames || hasExperiences || features.enablePrivateAccess) {
    return 'completo';
  }
  return 'essencial';
}

export function slugifySiteId(p1: string, p2: string): string {
  const raw = `${p1.trim() || 'seu'}-e-${p2.trim() || 'amor'}`;
  return (
    raw
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'nosso-espaco'
  );
}

export function getThemePreset(id: BuilderThemeId): BuilderThemePreset {
  return BUILDER_THEMES.find((t) => t.id === id) || BUILDER_THEMES[0];
}

export function countActiveModules(features: SiteFeatures): number {
  return MODULE_REGISTRY.filter((mod) => {
    if (mod.parent && features[mod.parent] === false) return false;
    return Boolean(features[mod.key] ?? mod.defaultEnabled);
  }).length;
}

export function buildAcrosticSample(word: string) {
  const clean = (word || 'AMOR')
    .toUpperCase()
    .replace(/[^A-ZÀ-Ú]/g, '')
    .slice(0, 8);
  const dictionary: Record<string, string> = {
    A: 'legria em cada detalhe',
    B: 'risa que ilumina meus dias',
    C: 'arinho que acalma o coração',
    D: 'estino que me trouxe você',
    E: 'ternidade que quero construir',
    F: 'elicidade verdadeira a dois',
    G: 'estos simples que dizem tudo',
    H: 'istória única que vivemos',
    I: 'nspiração em todos os momentos',
    J: 'ornada que faz sentido juntos',
    K: 'ilômetros que o amor venceu',
    L: 'uz que guia o nosso caminho',
    M: 'emórias que nunca vou esquecer',
    N: 'oites de risada e paz',
    O: 'lhar que me faz sentir em casa',
    P: 'az de ter você por perto',
    Q: 'uerer sempre mais ao seu lado',
    R: 'azão do meu melhor sorriso',
    S: 'onhos que realizamos juntos',
    T: 'empo que para com você',
    U: 'nião que nos fortalece sempre',
    V: 'ida inteira pela frente',
    W: 'ows que nunca param de surgir',
    X: 'amego que aquece a alma',
    Y: 'ou & me, pra sempre',
    Z: 'elo em cada palavra',
  };
  return (clean || 'AMOR').split('').map((letter) => ({
    letter,
    short: dictionary[letter] || 'mor em cada capítulo',
    long: 'Você poderá personalizar cada frase direto no seu painel exclusivo.',
  }));
}

export function exportDraftToProfileJson(draft: SalesDraft) {
  const p1 = draft.partner1Name.trim() || 'Parceiro 1';
  const p2 = draft.partner2Name.trim() || 'Parceiro 2';
  const theme = getThemePreset(draft.themeId);
  const siteId = slugifySiteId(p1, p2);
  const acrostic = draft.features.enableAcrostic ? buildAcrosticSample(draft.acrosticWord) : [];

  return {
    id: siteId,
    couple: {
      partner1: {
        name: p1,
        playerId: 'partner1',
        gender: draft.partner1Gender,
        ...(draft.partner1BirthDate ? { birthDate: draft.partner1BirthDate } : {}),
        avatar: '/avatars/avatar_1.webp',
      },
      partner2: {
        name: p2,
        playerId: 'partner2',
        gender: draft.partner2Gender,
        ...(draft.partner2BirthDate ? { birthDate: draft.partner2BirthDate } : {}),
        avatar: '/avatars/avatar_2.webp',
      },
    },
    relationship: {
      startDate: draft.startDate || new Date().toISOString().slice(0, 10),
    },
    theme: {
      colors: {
        bg: theme.bg,
        primary: theme.primary,
        secondary: theme.secondary,
        accent: theme.accent,
        text: '#ffffff',
        textSecondary: '#a1a1aa',
        cardBg: theme.cardBg,
        cardBorder: theme.cardBorder,
      },
    },
    heroSubtitle: draft.heroSubtitle.trim() || 'Você é o melhor capítulo da minha vida',
    loveMessagesTitle: draft.loveMessagesTitle.trim() || 'Para o Amor da Minha Vida',
    loveMessages: draft.loveMessageSample.trim() ? [draft.loveMessageSample.trim()] : [],
    letter: {
      direction: draft.letterDirection,
      closing: draft.letterClosing.trim() || 'Com todo meu amor,',
      paragraphs: draft.letterBody
        .split('\n')
        .map((p) => p.trim())
        .filter(Boolean),
    },
    acrostic,
    branding: {
      menuTitle: draft.menuTitle.trim() || `${p1} & ${p2}`,
      adminTitle: 'Painel do Casal',
    },
    features: draft.features,
  };
}

export function isGameEnabled(draft: SalesDraft, key: FeatureKey): boolean {
  if (!draft.features.enableGames) return false;
  return Boolean(draft.features[key]);
}
