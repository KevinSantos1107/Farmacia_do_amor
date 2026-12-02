import type { WordDuelDailyScore } from './types';

export const DAILY_SCORE_TIMEZONE = 'America/Sao_Paulo';
export const PRESENCE_OFFLINE_THRESHOLD_MS = 25_000;

/**
 * Retorna a chave do dia atual no formato YYYY-MM-DD (horário de Brasília),
 * garantindo que ambos os jogadores e o servidor usem o mesmo dia civil.
 */
export function getDailyScoreDateKey(now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: DAILY_SCORE_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);

    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;

    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback seguro usando UTC-3 caso Intl falhe em ambientes restritos
  }

  const shifted = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Calcula quantos milissegundos faltam para a próxima meia-noite no fuso de Brasília.
 */
export function getMsUntilNextDailyReset(now: Date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: DAILY_SCORE_TIMEZONE,
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).formatToParts(now);

    const hourRaw = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
    const hour = hourRaw === 24 ? 0 : hourRaw;
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
    const second = Number(parts.find((p) => p.type === 'second')?.value ?? 0);

    const elapsedTodayMs = ((hour * 60 + minute) * 60 + second) * 1000 + now.getMilliseconds();
    const remaining = 24 * 60 * 60 * 1000 - elapsedTodayMs;
    return Math.max(1000, remaining + 250);
  } catch {
    const shifted = new Date(now.getTime() - 3 * 60 * 60 * 1000);
    const elapsedTodayMs =
      ((shifted.getUTCHours() * 60 + shifted.getUTCMinutes()) * 60 + shifted.getUTCSeconds()) * 1000 +
      shifted.getUTCMilliseconds();
    return Math.max(1000, 24 * 60 * 60 * 1000 - elapsedTodayMs + 250);
  }
}

/**
 * Retorna true se o jogador está offline no documento de presença (ou sem heartbeat há >25s).
 */
export function isPresencePlayerOffline(
  presenceState: string | undefined,
  lastSeen: number | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!presenceState || presenceState === 'offline') return true;
  if (typeof lastSeen !== 'number' || !Number.isFinite(lastSeen)) return true;
  return nowMs - lastSeen > PRESENCE_OFFLINE_THRESHOLD_MS;
}

export interface ResolvedDailyScore {
  date: string;
  p1Wins: number;
  p2Wins: number;
  previousP1Wins: number;
  previousP2Wins: number;
  lastWinnerId: string | null;
}

/**
 * Normaliza o placar do Firestore para a exibição atual.
 * - No mesmo dia: retorna os pontos do dia.
 * - Em dia diferente: se `allowMidnightCarryOver` for true (sessão ativa atravessou a meia-noite),
 *   preserva o placar em andamento até que ambos fechem o site; caso contrário, retorna 0 x 0.
 */
export function resolveEffectiveDailyScore(
  dailyScore: WordDuelDailyScore | null | undefined,
  p1Id: string,
  p2Id: string,
  todayKey: string = getDailyScoreDateKey(),
  allowMidnightCarryOver: boolean = false
): ResolvedDailyScore {
  const isSameDay = !!dailyScore && dailyScore.date === todayKey;
  const hasPoints =
    !!dailyScore &&
    ((typeof dailyScore.p1Wins === 'number' && dailyScore.p1Wins > 0) ||
      (typeof dailyScore.p2Wins === 'number' && dailyScore.p2Wins > 0));

  if (!dailyScore || (!isSameDay && !(allowMidnightCarryOver && hasPoints))) {
    return {
      date: todayKey,
      p1Wins: 0,
      p2Wins: 0,
      previousP1Wins: 0,
      previousP2Wins: 0,
      lastWinnerId: null,
    };
  }

  const p1Wins = typeof dailyScore.p1Wins === 'number' && dailyScore.p1Wins >= 0 ? dailyScore.p1Wins : 0;
  const p2Wins = typeof dailyScore.p2Wins === 'number' && dailyScore.p2Wins >= 0 ? dailyScore.p2Wins : 0;
  const lastWinnerId =
    dailyScore.lastWinnerId === p1Id || dailyScore.lastWinnerId === p2Id ? dailyScore.lastWinnerId : null;

  const fallbackPrevP1 = lastWinnerId === p1Id ? Math.max(0, p1Wins - 1) : p1Wins;
  const fallbackPrevP2 = lastWinnerId === p2Id ? Math.max(0, p2Wins - 1) : p2Wins;

  const previousP1Wins =
    typeof dailyScore.previousP1Wins === 'number' && dailyScore.previousP1Wins >= 0
      ? dailyScore.previousP1Wins
      : fallbackPrevP1;
  const previousP2Wins =
    typeof dailyScore.previousP2Wins === 'number' && dailyScore.previousP2Wins >= 0
      ? dailyScore.previousP2Wins
      : fallbackPrevP2;

  return {
    date: dailyScore.date,
    p1Wins,
    p2Wins,
    previousP1Wins,
    previousP2Wins,
    lastWinnerId,
  };
}
