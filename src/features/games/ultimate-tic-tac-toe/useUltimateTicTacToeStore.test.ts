import { describe, it, expect, beforeEach } from 'vitest';
import { useUltimateTicTacToeStore } from './useUltimateTicTacToeStore';
import { applyMove, createEmptyCells, createEmptyMiniBoards, createInitialBoardState } from './gameLogic';
import type { UltimateTTTRoom } from './types';

function makeRoom(overrides: Partial<UltimateTTTRoom> = {}): UltimateTTTRoom {
  return {
    roomId: 'kevin_iara',
    p1Id: 'kevin',
    p2Id: 'iara',
    status: 'playing',
    hostId: 'kevin',
    xPlayerId: 'kevin',
    oPlayerId: 'iara',
    cells: createEmptyCells(),
    miniBoards: createEmptyMiniBoards(),
    activeBoard: -1,
    currentTurn: 'X',
    winner: '',
    winningLine: null,
    lastMove: null,
    moveCount: 0,
    roundNumber: 1,
    ...overrides,
  };
}

describe('useUltimateTicTacToeStore (Zustand + reconciliação otimista)', () => {
  beforeEach(() => {
    useUltimateTicTacToeStore.getState().resetStore();
  });

  it('mantém o estado otimista até o snapshot do Firestore alcançar o moveCount', () => {
    const initialRoom = makeRoom({ moveCount: 0 });
    useUltimateTicTacToeStore.getState().setRoom(initialRoom);

    const moved = applyMove(createInitialBoardState(), 4, 2, 'X');
    expect(moved.ok).toBe(true);
    if (!moved.ok) return;

    useUltimateTicTacToeStore.getState().setOptimisticBoard(moved.nextState);
    expect(useUltimateTicTacToeStore.getState().optimisticBoard?.moveCount).toBe(1);

    // Snapshot atrasado (ainda moveCount 0) não apaga o estado otimista
    useUltimateTicTacToeStore.getState().setRoom(makeRoom({ moveCount: 0 }));
    expect(useUltimateTicTacToeStore.getState().optimisticBoard?.moveCount).toBe(1);

    // Snapshot autoritativo (moveCount 1) reconcilia e limpa optimisticBoard
    useUltimateTicTacToeStore.getState().setRoom(
      makeRoom({
        moveCount: 1,
        cells: moved.nextState.cells,
        activeBoard: 2,
        currentTurn: 'O',
      })
    );
    expect(useUltimateTicTacToeStore.getState().optimisticBoard).toBeNull();
  });
});
