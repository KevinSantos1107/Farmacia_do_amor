import type { FeatureKey, SiteConfig, SiteFeatures } from './siteConfig.schema';

export type ModuleCategory = 'home' | 'experiences' | 'games' | 'platform';

export interface ModuleDefinition {
  key: FeatureKey;
  label: string;
  description: string;
  category: ModuleCategory;
  defaultEnabled: boolean;
  /** Módulo pai (ex: jogos individuais dependem de enableGames) */
  parent?: FeatureKey;
  /** Rotas públicas associadas a este módulo */
  routes?: string[];
  /** Rota do painel administrativo associada a este módulo */
  adminPath?: string;
  /** ID de seção na Home para rolagem */
  navSectionId?: string;
}

export const MODULE_CATEGORIES: Array<{
  id: ModuleCategory;
  title: string;
  description: string;
}> = [
  {
    id: 'home',
    title: 'Página Inicial',
    description: 'Seções visíveis na rolagem principal do site.',
  },
  {
    id: 'experiences',
    title: 'Experiências Especiais',
    description: 'Páginas e recursos extras para personalizar o pacote.',
  },
  {
    id: 'games',
    title: 'Jogos do Casal',
    description: 'Ative a área de jogos e escolha exatamente quais jogos o perfil terá.',
  },
  {
    id: 'platform',
    title: 'Plataforma & Acesso',
    description: 'Controle temas, privacidade por link mágico e recursos de IA.',
  },
];

export const MODULE_REGISTRY: ModuleDefinition[] = [
  // ── Página Inicial ──────────────────────────────────────────────────────────
  {
    key: 'enableLetter',
    label: 'Carta de Amor',
    description: 'Seção de capa e carta personalizada na página inicial.',
    category: 'home',
    defaultEnabled: true,
    navSectionId: 'section-carta',
  },
  {
    key: 'enableCountdown',
    label: 'Contador de Tempo Juntos',
    description: 'Contagem em tempo real desde a data de início do relacionamento.',
    category: 'home',
    defaultEnabled: true,
    navSectionId: 'section-contador',
  },
  {
    key: 'enableMusic',
    label: 'Player de Músicas',
    description: 'Playlists e trilha sonora integrada (MP3 e YouTube).',
    category: 'home',
    defaultEnabled: true,
    navSectionId: 'section-musica',
    adminPath: '/admin/playlist',
  },
  {
    key: 'enableAlbum',
    label: 'Álbum de Fotos',
    description: 'Carrossel de álbuns e visualizador de fotos em tela cheia.',
    category: 'home',
    defaultEnabled: true,
    navSectionId: 'section-albuns',
    adminPath: '/admin/album',
  },
  {
    key: 'enableAcrostic',
    label: 'Acróstico',
    description: 'Cards expansíveis formando uma palavra ou nome especial.',
    category: 'home',
    defaultEnabled: true,
    navSectionId: 'section-acrostico',
  },
  {
    key: 'enableLoveMessages',
    label: 'Mensagens Românticas',
    description: 'Card de frases aleatórias com botão de sorteio.',
    category: 'home',
    defaultEnabled: true,
    navSectionId: 'section-mensagens',
  },
  {
    key: 'enableTimeline',
    label: 'Linha do Tempo',
    description: 'Seção e página "Nossa História" com marcos e fotos.',
    category: 'home',
    defaultEnabled: true,
    routes: ['/timeline'],
    navSectionId: 'section-historia',
    adminPath: '/admin/timeline',
  },

  // ── Experiências Especiais ──────────────────────────────────────────────────
  {
    key: 'enableMilestones',
    label: 'Universo de Marcos',
    description: 'Estatísticas e marcos astronômicos do tempo juntos.',
    category: 'experiences',
    defaultEnabled: true,
    routes: ['/universe'],
  },
  {
    key: 'enableStarMap',
    label: 'Mapa das Estrelas',
    description: 'Céu exato de uma data e local especial.',
    category: 'experiences',
    defaultEnabled: true,
    routes: ['/star-map'],
    adminPath: '/admin/starmap',
  },
  {
    key: 'enableRetrospective',
    label: 'Retrospectiva',
    description: 'Apresentação animada estilo stories com momentos do casal.',
    category: 'experiences',
    defaultEnabled: true,
    routes: ['/retrospective'],
    adminPath: '/admin/retrospective',
  },
  {
    key: 'enableDevotional',
    label: 'Devocional do Casal',
    description: 'Espaço de reflexão, versículos e oração a dois.',
    category: 'experiences',
    defaultEnabled: true,
    routes: ['/devotional'],
  },
  {
    key: 'enableRoulette',
    label: 'Roleta de Perguntas',
    description: 'Rodas interativas de perguntas configuráveis no painel.',
    category: 'experiences',
    defaultEnabled: true,
    adminPath: '/admin/roulette',
  },

  // ── Jogos do Casal ──────────────────────────────────────────────────────────
  {
    key: 'enableGames',
    label: 'Jogos do Casal (Geral)',
    description: 'Chave mestra: se desligada, oculta todos os jogos do site.',
    category: 'games',
    defaultEnabled: true,
  },
  {
    key: 'enableQuiz',
    label: 'Quiz do Casal',
    description: 'Perguntas personalizadas entre os parceiros e placar.',
    category: 'games',
    defaultEnabled: true,
    parent: 'enableGames',
    routes: ['/quiz'],
    adminPath: '/admin/quiz',
  },
  {
    key: 'enableWordGame',
    label: 'Jogo de Palavras',
    description: 'Desafio diário de descobrir palavras de 5 letras.',
    category: 'games',
    defaultEnabled: true,
    parent: 'enableGames',
    routes: ['/word-game'],
  },
  {
    key: 'enableWordDuel',
    label: 'Duelo de Palavras',
    description: 'Batalha em tempo real de palavras entre o casal.',
    category: 'games',
    defaultEnabled: true,
    parent: 'enableGames',
    routes: ['/word-duel'],
  },
  {
    key: 'enableMemoryGame',
    label: 'Jogo da Memória',
    description: 'Memória usando as próprias fotos do álbum do casal.',
    category: 'games',
    defaultEnabled: true,
    parent: 'enableGames',
    routes: ['/memory-game'],
  },
  {
    key: 'enableSnake',
    label: 'Cobrinha',
    description: 'Minijogo clássico com recordes sincronizados.',
    category: 'games',
    defaultEnabled: true,
    parent: 'enableGames',
    routes: ['/snake'],
  },
  {
    key: 'enableSync',
    label: 'Sincronia',
    description: 'Jogo cooperativo em tempo real para testar a sintonia.',
    category: 'games',
    defaultEnabled: true,
    parent: 'enableGames',
    routes: ['/sync'],
  },
  {
    key: 'enableUltimateTicTacToe',
    label: 'Jogo da Velha Supreme',
    description: 'Duelo estratégico em tempo real com tabuleiro 3x3 aninhado.',
    category: 'games',
    defaultEnabled: true,
    parent: 'enableGames',
    routes: ['/ultimate-tic-tac-toe'],
  },

  // ── Plataforma & Acesso ─────────────────────────────────────────────────────
  {
    key: 'enableThemes',
    label: 'Seletor de Temas Animados',
    description: 'Permite alternar entre Meteoros, Corações, Aurora e Neve.',
    category: 'platform',
    defaultEnabled: true,
  },
  {
    key: 'enablePrivateAccess',
    label: 'Acesso Privado (Token Mágico)',
    description: 'Quando ativo, exige link com token para entrar. Desativado = site aberto.',
    category: 'platform',
    defaultEnabled: true,
    adminPath: '/admin/tokens',
  },
  {
    key: 'enableAiFeatures',
    label: 'Recursos de IA (Gemini)',
    description: 'Habilita geração automática de perguntas no Quiz e reflexões no Devocional.',
    category: 'platform',
    defaultEnabled: true,
  },
];

const MODULE_BY_KEY = new Map<FeatureKey, ModuleDefinition>(
  MODULE_REGISTRY.map((mod) => [mod.key, mod])
);

/**
 * Verifica se um módulo está ativo para a configuração informada.
 * - Flags opcionais ausentes assumem `defaultEnabled` (compatibilidade retroativa).
 * - Se um módulo tiver `parent` (ex: jogos individuais -> enableGames), ambos precisam estar ativos.
 */
export function isModuleEnabled(
  config: SiteConfig | null | undefined,
  key: FeatureKey
): boolean {
  const def = MODULE_BY_KEY.get(key);
  const features = config?.features;

  if (def?.parent) {
    const parentVal = features?.[def.parent];
    const parentDef = MODULE_BY_KEY.get(def.parent);
    const parentEnabled =
      typeof parentVal === 'boolean' ? parentVal : (parentDef?.defaultEnabled ?? true);
    if (!parentEnabled) return false;
  }

  const raw = features?.[key];
  if (typeof raw === 'boolean') return raw;
  return def?.defaultEnabled ?? true;
}

/**
 * Retorna um objeto `SiteFeatures` completo preenchendo defaults seguros
 * para qualquer flag opcional que ainda não exista no Firestore.
 */
export function normalizeFeatures(
  candidate?: Partial<SiteFeatures>,
  fallback?: Partial<SiteFeatures>
): SiteFeatures {
  const result: Record<string, boolean> = {};
  for (const mod of MODULE_REGISTRY) {
    const fromCandidate = candidate?.[mod.key];
    const fromFallback = fallback?.[mod.key];
    result[mod.key] =
      typeof fromCandidate === 'boolean'
        ? fromCandidate
        : typeof fromFallback === 'boolean'
        ? fromFallback
        : mod.defaultEnabled;
  }
  return result as unknown as SiteFeatures;
}
