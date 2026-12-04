/**
 * src/features/games/ultimate-tic-tac-toe/gameLogic.ts
 *
 * Regras puras do Jogo da Velha Supremo (Ultimate Tic-Tac-Toe),
 * atribuição/alternância de papéis (X/O) e atualização do placar diário.
 */

import {
  getDailyScoreDateKey,
  isPresencePlayerOffline,
} from '../word-duel/dailyScore';
import type { SyncPresenceDoc } from '../sync/components/SyncPresenceBeacon';
import type {
  CellValue,
  GameWinner,
  MiniBoardStatus,
  PlayerSymbol,
  UltimateTTTBoardState,
  UltimateTTTDailyScore,
} from './types';

export const TOTAL_MINI_BOARDS = 9;
export const CELLS_PER_MINI_BOARD = 9;
export const TOTAL_CELLS = TOTAL_MINI_BOARDS * CELLS_PER_MINI_BOARD;

export const WINNING_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const QUADRANT_LABELS: readonly string[] = [
  'Superior Esquerdo',
  'Superior Centro',
  'Superior Direito',
  'Centro Esquerdo',
  'Centro',
  'Centro Direito',
  'Inferior Esquerdo',
  'Inferior Centro',
  'Inferior Direito',
];

export function createEmptyCells(): CellValue[] {
  return Array<CellValue>(TOTAL_CELLS).fill('');
}

export function createEmptyMiniBoards(): MiniBoardStatus[] {
  return Array<MiniBoardStatus>(TOTAL_MINI_BOARDS).fill('');
}

export function createInitialBoardState(): UltimateTTTBoardState {
  return {
    status: 'playing',
    cells: createEmptyCells(),
    miniBoards: createEmptyMiniBoards(),
    activeBoard: -1,
    currentTurn: 'X',
    winner: '',
    winningLine: null,
    lastMove: null,
    moveCount: 0,
  };
}

/**
 * Verifica se há 3 símbolos iguais alinhados em uma grade 3x3 (índices 0..8).
 * Retorna a tripla vencedora ou null.
 */
export function checkThreeInRow(
  grid: readonly string[],
  symbol: PlayerSymbol
): [number, number, number] | null {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    if (grid[a] === symbol && grid[b] === symbol && grid[c] === symbol) {
      return line;
    }
  }
  return null;
}

/**
 * Retorna a linha vencedora dentro de um mini-tabuleiro específico, caso já tenha sido vencido.
 */
export function getMiniBoardWinningLine(
  cells: readonly CellValue[],
  boardIndex: number
): { winner: PlayerSymbol; line: [number, number, number] } | null {
  const start = boardIndex * CELLS_PER_MINI_BOARD;
  const slice = cells.slice(start, start + CELLS_PER_MINI_BOARD);
  const xLine = checkThreeInRow(slice, 'X');
  if (xLine) return { winner: 'X', line: xLine };
  const oLine = checkThreeInRow(slice, 'O');
  if (oLine) return { winner: 'O', line: oLine };
  return null;
}

/**
 * Normaliza arrays possivelmente incompletos do Firestore para os tamanhos exatos (81 e 9).
 */
export function normalizeBoardArrays(
  rawCells?: readonly CellValue[] | null,
  rawMiniBoards?: readonly MiniBoardStatus[] | null
): { cells: CellValue[]; miniBoards: MiniBoardStatus[] } {
  const cells = createEmptyCells();
  if (Array.isArray(rawCells)) {
    for (let i = 0; i < TOTAL_CELLS; i++) {
      const val = rawCells[i];
      if (val === 'X' || val === 'O') cells[i] = val;
    }
  }

  const miniBoards = createEmptyMiniBoards();
  if (Array.isArray(rawMiniBoards)) {
    for (let i = 0; i < TOTAL_MINI_BOARDS; i++) {
      const val = rawMiniBoards[i];
      if (val === 'X' || val === 'O' || val === 'draw') miniBoards[i] = val;
    }
  }

  return { cells, miniBoards };
}

/**
 * Valida se uma jogada é permitida segundo todas as regras do Jogo da Velha Supremo.
 */
export function validateMove(
  state: UltimateTTTBoardState,
  board: number,
  cell: number,
  symbol: PlayerSymbol
): { valid: true } | { valid: false; reason: string } {
  if (state.status !== 'playing' || state.winner !== '') {
    return { valid: false, reason: 'A partida já foi encerrada.' };
  }
  if (state.currentTurn !== symbol) {
    return { valid: false, reason: 'Aguarde a sua vez.' };
  }
  if (
    !Number.isInteger(board) ||
    board < 0 ||
    board >= TOTAL_MINI_BOARDS ||
    !Number.isInteger(cell) ||
    cell < 0 ||
    cell >= CELLS_PER_MINI_BOARD
  ) {
    return { valid: false, reason: 'Posição inválida no tabuleiro.' };
  }
  if (state.miniBoards[board] !== '') {
    return { valid: false, reason: 'Este mini-tabuleiro já está concluído.' };
  }
  if (state.activeBoard !== -1 && state.activeBoard !== board) {
    return { valid: false, reason: 'Jogue no mini-tabuleiro destacado.' };
  }
  const flatIdx = board * CELLS_PER_MINI_BOARD + cell;
  if (state.cells[flatIdx] !== '') {
    return { valid: false, reason: 'Esta casa já está ocupada.' };
  }
  return { valid: true };
}

export type ApplyMoveResult =
  | { ok: true; nextState: UltimateTTTBoardState }
  | { ok: false; reason: string };

/**
 * Aplica uma jogada imutavelmente e resolve vitória/empate em dois níveis
 * (mini-tabuleiro e tabuleiro principal), além de determinar o próximo mini-tabuleiro ativo.
 */
export function applyMove(
  state: UltimateTTTBoardState,
  board: number,
  cell: number,
  symbol: PlayerSymbol
): ApplyMoveResult {
  const check = validateMove(state, board, cell, symbol);
  if (!check.valid) {
    return { ok: false, reason: check.reason };
  }

  const nextCells = [...state.cells];
  const nextMiniBoards = [...state.miniBoards];
  const flatIdx = board * CELLS_PER_MINI_BOARD + cell;
  nextCells[flatIdx] = symbol;

  // 1. Verifica vitória/empate no mini-tabuleiro jogado
  const start = board * CELLS_PER_MINI_BOARD;
  const miniSlice = nextCells.slice(start, start + CELLS_PER_MINI_BOARD);
  const miniWinLine = checkThreeInRow(miniSlice, symbol);
  if (miniWinLine) {
    nextMiniBoards[board] = symbol;
  } else if (miniSlice.every((c) => c !== '')) {
    nextMiniBoards[board] = 'draw';
  }

  // 2. Verifica vitória/empate no tabuleiro principal
  let nextWinner: GameWinner = '';
  let nextWinningLine: number[] | null = null;
  let nextStatus = state.status;
  let nextActiveBoard = -1;
  let nextTurn: PlayerSymbol = symbol === 'X' ? 'O' : 'X';

  const mainWinLine = checkThreeInRow(nextMiniBoards, symbol);
  if (mainWinLine) {
    nextWinner = symbol;
    nextWinningLine = [...mainWinLine];
    nextStatus = 'finished';
    nextActiveBoard = -1;
    nextTurn = symbol;
  } else if (nextMiniBoards.every((m) => m !== '')) {
    nextWinner = 'draw';
    nextWinningLine = null;
    nextStatus = 'finished';
    nextActiveBoard = -1;
  } else {
    // 3. Regra central + exceção de jogada livre:
    // Se o mini-tabuleiro de destino (correspondente à célula jogada) estiver em aberto,
    // o adversário é obrigado a jogar nele; caso contrário, jogada livre (-1).
    nextActiveBoard = nextMiniBoards[cell] === '' ? cell : -1;
  }

  return {
    ok: true,
    nextState: {
      status: nextStatus,
      cells: nextCells,
      miniBoards: nextMiniBoards,
      activeBoard: nextActiveBoard,
      currentTurn: nextTurn,
      winner: nextWinner,
      winningLine: nextWinningLine,
      lastMove: { board, cell, symbol },
      moveCount: state.moveCount + 1,
    },
  };
}

/**
 * Sorteia os papéis X e O entre os dois parceiros.
 */
export function assignRolesRandomly(
  p1Id: string,
  p2Id: string,
  randomFn: () => number = Math.random
): { xPlayerId: string; oPlayerId: string } {
  const p1IsX = randomFn() < 0.5;
  return {
    xPlayerId: p1IsX ? p1Id : p2Id,
    oPlayerId: p1IsX ? p2Id : p1Id,
  };
}

/**
 * Mantém X e O escolhidos pelos jogadores e alterna apenas quem começa na revanche.
 */
export function getNextStarterForRematch(
  currentStarterId: string | null | undefined,
  xPlayerId: string,
  oPlayerId: string,
  p1Id: string,
  p2Id: string
): { starterId: string; currentTurn: PlayerSymbol } {
  const starterId =
    currentStarterId === p1Id
      ? p2Id
      : currentStarterId === p2Id
        ? p1Id
        : oPlayerId;
  const currentTurn: PlayerSymbol = starterId === xPlayerId ? 'X' : 'O';
  return { starterId, currentTurn };
}

/**
 * Calcula o próximo placar diário após uma vitória, replicando exatamente
 * a regra do Duelo de Palavras (zera à meia-noite de Brasília, mas preserva
 * uma sessão contínua que atravessou a meia-noite com os jogadores online).
 */
export function computeNextDailyScoreOnWin(
  existingScore: Partial<UltimateTTTDailyScore> | null | undefined,
  winnerPlayerId: string,
  p1Id: string,
  p2Id: string,
  presenceData: SyncPresenceDoc | null | undefined,
  nowMs: number = Date.now()
): UltimateTTTDailyScore {
  const todayKey = getDailyScoreDateKey(new Date(nowMs));
  const isSameDay = existingScore?.date === todayKey;

  const p1LastSeen = presenceData?.lastSeen?.[p1Id];
  const p2LastSeen = presenceData?.lastSeen?.[p2Id];
  const p1State = presenceData?.presence?.[p1Id];
  const p2State = presenceData?.presence?.[p2Id];

  const anyPlayerActive =
    !isPresencePlayerOffline(p1State, p1LastSeen, nowMs) ||
    !isPresencePlayerOffline(p2State, p2LastSeen, nowMs) ||
    (!!p1State && p1State !== 'offline' && typeof p1LastSeen === 'number' && nowMs - p1LastSeen <= 60_000) ||
    (!!p2State && p2State !== 'offline' && typeof p2LastSeen === 'number' && nowMs - p2LastSeen <= 60_000);

  const isRecentScore =
    typeof existingScore?.updatedAt === 'number' && nowMs - existingScore.updatedAt <= 12 * 60 * 60 * 1000;

  const hasCarryOverPoints =
    ((typeof existingScore?.p1Wins === 'number' && existingScore.p1Wins > 0) ||
      (typeof existingScore?.p2Wins === 'number' && existingScore.p2Wins > 0)) &&
    anyPlayerActive &&
    isRecentScore;

  const keepExistingScore = isSameDay || hasCarryOverPoints;
  const effectiveScoreDate = isSameDay
    ? todayKey
    : hasCarryOverPoints && existingScore?.date
      ? existingScore.date
      : todayKey;

  const baseP1 =
    keepExistingScore && typeof existingScore?.p1Wins === 'number' && existingScore.p1Wins >= 0
      ? existingScore.p1Wins
      : 0;
  const baseP2 =
    keepExistingScore && typeof existingScore?.p2Wins === 'number' && existingScore.p2Wins >= 0
      ? existingScore.p2Wins
      : 0;

  const isP1Winner = winnerPlayerId === p1Id;

  return {
    date: effectiveScoreDate,
    p1Wins: isP1Winner ? baseP1 + 1 : baseP1,
    p2Wins: isP1Winner ? baseP2 : baseP2 + 1,
    previousP1Wins: baseP1,
    previousP2Wins: baseP2,
    lastWinnerId: winnerPlayerId,
    updatedAt: nowMs,
  };
}
