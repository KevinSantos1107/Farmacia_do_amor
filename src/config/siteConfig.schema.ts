export interface AcrosticItem {
  letter: string;
  short: string;
  long: string;
  color?: string;
}

export interface SiteFeatures {
  // Flags principais (obrigatórias — compatibilidade retroativa)
  enableTimeline: boolean;
  enableGames: boolean;
  enableMusic: boolean;
  enableAlbum: boolean;

  // Seções da página inicial (opcionais — padrão true quando ausentes)
  enableLetter?: boolean;
  enableCountdown?: boolean;
  enableAcrostic?: boolean;
  enableLoveMessages?: boolean;

  // Experiências especiais
  enableMilestones?: boolean;
  enableStarMap?: boolean;
  enableRetrospective?: boolean;
  enableDevotional?: boolean;
  enableRoulette?: boolean;

  // Jogos individuais (dependem de enableGames)
  enableQuiz?: boolean;
  enableWordGame?: boolean;
  enableWordDuel?: boolean;
  enableMemoryGame?: boolean;
  enableSnake?: boolean;
  enableSync?: boolean;
  enableUltimateTicTacToe?: boolean;

  // Plataforma e acesso
  enableThemes?: boolean;
  enablePrivateAccess?: boolean;
  enableAiFeatures?: boolean;
}

export type FeatureKey = keyof SiteFeatures;

export type LetterDirection = 'p1-to-p2' | 'p2-to-p1' | 'couple';

export interface SiteConfig {
  id: string;
  couple: {
    partner1: {
      /** Display name shown in UI — can change freely */
      name: string;
      /**
       * Stable internal ID used as Firestore document key.
       * Set ONCE when the site is created; NEVER change afterwards.
       * Existing sites: 'kevin'. New sites default to 'partner1'.
       */
      playerId: string;
      photoUrl?: string;
      _photoPublicId?: string;
      birthDate?: string;
      gender?: 'M' | 'F';
      avatar?: string;
    };
    partner2: {
      name: string;
      playerId: string;
      photoUrl?: string;
      _photoPublicId?: string;
      birthDate?: string;
      gender?: 'M' | 'F';
      avatar?: string;
    };
  };
  relationship: {
    startDate: string; // ISO format e.g., '2024-06-12'
  };
  theme: {
    colors: {
      bg: string;
      primary: string;
      secondary: string;
      accent: string;
      text: string;
      textSecondary: string;
      cardBg: string;
      cardBorder: string;
    };
    font?: {
      heading: string;
      body: string;
    };
  };
  features: SiteFeatures;
  /** Imagem de capa exibida na seção da carta (fallback: /capa_principal.webp) */
  coverImageUrl?: string;
  _coverImagePublicId?: string;
  /** Subtítulo exibido abaixo dos nomes no Hero */
  heroSubtitle?: string;
  /** Mensagens românticas aleatórias */
  loveMessages?: string[];
  loveMessagesTitle?: string;
  /** Carta de amor */
  letter?: {
    paragraphs?: string[];
    greeting?: string;
    closing?: string;
    direction?: LetterDirection;
  };
  acrostic?: AcrosticItem[];
  /** Identidade visual / white-label opcional */
  branding?: {
    menuTitle?: string;
    adminTitle?: string;
    supportEmail?: string;
  };
}
