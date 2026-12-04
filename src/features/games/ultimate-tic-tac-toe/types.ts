/**
 * src/features/games/ultimate-tic-tac-toe/types.ts
 */

export type PlayerSymbol = 'X' | 'O';
export type CellValue = '' | PlayerSymbol;
export type MiniBoardStatus = '' | PlayerSymbol | 'draw';
export type GameWinner = '' | PlayerSymbol | 'draw';

export type UltimateTTTStatus = 'lobby' | 'inviting' | 'playing' | 'finished';

export interface UltimateTTTMove {
  board: number;
  cell: number;
  symbol: PlayerSymbol;
}

export interface UltimateTTTDailyScore {
  date: string; // YYYY-MM-DD (America/Sao_Paulo)
  p1Wins: number;
  p2Wins: number;
  previousP1Wins?: number;
  previousP2Wins?: number;
  lastWinnerId?: string | null;
  updatedAt?: number;
}

export interface UltimateTTTRoom {
  roomId: string;
  p1Id: string;
  p2Id: string;
  status: UltimateTTTStatus;
  hostId: string;
  inviteExpiresAt?: number | null;
  xPlayerId: string | null;
  oPlayerId: string | null;
  starterId?: string | null;
  cells: CellValue[]; // 81 posições (board * 9 + cell)
  miniBoards: MiniBoardStatus[]; // 9 posições
  activeBoard: number; // -1 = jogada livre, 0..8 = mini-tabuleiro obrigatório
  currentTurn: PlayerSymbol;
  winner: GameWinner;
  winningLine: number[] | null;
  lastMove: UltimateTTTMove | null;
  moveCount: number;
  roundNumber: number;
  dailyScore?: UltimateTTTDailyScore | null;
  rematchReady?: Record<string, boolean>;
  endGameProposal?: { by: string } | null;
  leftBy?: string | null;
  leftAt?: number | null;
  updatedAt?: unknown;
}

export interface UltimateTTTBoardState {
  status: UltimateTTTStatus;
  cells: CellValue[];
  miniBoards: MiniBoardStatus[];
  activeBoard: number;
  currentTurn: PlayerSymbol;
  winner: GameWinner;
  winningLine: number[] | null;
  lastMove: UltimateTTTMove | null;
  moveCount: number;
}
