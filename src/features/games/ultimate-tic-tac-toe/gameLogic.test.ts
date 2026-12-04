import { describe, it, expect } from 'vitest';
import {
  applyMove,
  assignRolesRandomly,
  computeNextDailyScoreOnWin,
  createEmptyCells,
  createEmptyMiniBoards,
  createInitialBoardState,
  getNextStarterForRematch,
  validateMove,
} from './gameLogic';
import type { UltimateTTTBoardState } from './types';

function makeBoardWith(overrides: Partial<UltimateTTTBoardState>): UltimateTTTBoardState {
  return {
    ...createInitialBoardState(),
    ...overrides,
  };
}

describe('Ultimate Tic-Tac-Toe — Regras do Jogo', () => {
  it('inicia com 81 células vazias, 9 mini-tabuleiros em aberto, jogada livre e turno de X', () => {
    const state = createInitialBoardState();
    expect(state.cells).toHaveLength(81);
    expect(state.cells.every((c) => c === '')).toBe(true);
    expect(state.miniBoards).toHaveLength(9);
    expect(state.miniBoards.every((m) => m === '')).toBe(true);
    expect(state.activeBoard).toBe(-1);
    expect(state.currentTurn).toBe('X');
    expect(state.winner).toBe('');
    expect(state.status).toBe('playing');
  });

  it('direciona o próximo jogador ao mini-tabuleiro correspondente à célula jogada', () => {
    const state = createInitialBoardState();
    const res = applyMove(state, 4, 2, 'X');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.nextState.cells[4 * 9 + 2]).toBe('X');
    expect(res.nextState.activeBoard).toBe(2);
    expect(res.nextState.currentTurn).toBe('O');
    expect(res.nextState.moveCount).toBe(1);
  });

  it('rejeita jogada fora do mini-tabuleiro obrigatório ou em célula ocupada', () => {
    const state = makeBoardWith({
      activeBoard: 2,
      currentTurn: 'O',
    });

    const wrongBoard = validateMove(state, 0, 0, 'O');
    expect(wrongBoard.valid).toBe(false);

    const wrongTurn = validateMove(state, 2, 0, 'X');
    expect(wrongTurn.valid).toBe(false);

    const res = applyMove(state, 2, 5, 'O');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // Célula 2*9+5 ocupada não pode ser sobrescrita
    const occupiedState = makeBoardWith({
      cells: res.nextState.cells,
      activeBoard: 2,
      currentTurn: 'X',
    });
    const occupied = validateMove(occupiedState, 2, 5, 'X');
    expect(occupied.valid).toBe(false);
  });

  it('trava mini-tabuleiro vencido com símbolo do vencedor e bloqueia novas jogadas nele', () => {
    const cells = createEmptyCells();
    // X já tem (0,0) e (0,1)
    cells[0] = 'X';
    cells[1] = 'X';
    const state = makeBoardWith({ cells, activeBoard: 0, currentTurn: 'X' });

    const res = applyMove(state, 0, 2, 'X');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.nextState.miniBoards[0]).toBe('X');
    // Como jogou na célula 2 (mini-tabuleiro 2 ainda aberto), próximo activeBoard é 2
    expect(res.nextState.activeBoard).toBe(2);

    // Tentativa de jogar no mini-tabuleiro 0 travado falha mesmo em jogada livre
    const freeState = makeBoardWith({
      cells: res.nextState.cells,
      miniBoards: res.nextState.miniBoards,
      activeBoard: -1,
      currentTurn: 'O',
    });
    expect(validateMove(freeState, 0, 4, 'O').valid).toBe(false);
  });

  it('concede jogada livre (-1) quando o mini-tabuleiro de destino já está vencido ou empatado', () => {
    const miniBoards = createEmptyMiniBoards();
    miniBoards[7] = 'O'; // já vencido
    miniBoards[8] = 'draw'; // já empatado

    const state = makeBoardWith({
      miniBoards,
      activeBoard: 3,
      currentTurn: 'X',
    });

    const res1 = applyMove(state, 3, 7, 'X');
    expect(res1.ok).toBe(true);
    if (res1.ok) {
      expect(res1.nextState.activeBoard).toBe(-1);
    }

    const res2 = applyMove(state, 3, 8, 'X');
    expect(res2.ok).toBe(true);
    if (res2.ok) {
      expect(res2.nextState.activeBoard).toBe(-1);
    }
  });

  it('concede jogada livre quando a jogada conclui o próprio mini-tabuleiro de destino', () => {
    const cells = createEmptyCells();
    // Mini-tabuleiro 4 tem X em 0 e 8; falta o centro (4)
    cells[4 * 9 + 0] = 'X';
    cells[4 * 9 + 8] = 'X';
    const state = makeBoardWith({ cells, activeBoard: 4, currentTurn: 'X' });

    const res = applyMove(state, 4, 4, 'X');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.nextState.miniBoards[4]).toBe('X');
    expect(res.nextState.activeBoard).toBe(-1);
  });

  it('marca mini-tabuleiro como draw quando enche sem vencedor', () => {
    const cells = createEmptyCells();
    // Mini-tabuleiro 1 quase cheio sem linha:
    // X O X
    // X O O
    // O X _
    const pattern: ('X' | 'O' | '')[] = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', ''];
    pattern.forEach((v, i) => {
      cells[1 * 9 + i] = v;
    });
    const state = makeBoardWith({ cells, activeBoard: 1, currentTurn: 'X' });

    const res = applyMove(state, 1, 8, 'X');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.nextState.miniBoards[1]).toBe('draw');
    expect(res.nextState.status).toBe('playing');
    expect(res.nextState.winner).toBe('');
  });

  it('encerra o jogo com vitória quando um jogador completa 3 mini-tabuleiros em linha', () => {
    const cells = createEmptyCells();
    const miniBoards = createEmptyMiniBoards();
    miniBoards[0] = 'X';
    miniBoards[4] = 'X';
    // Mini-tabuleiro 8 quase vencido por X (células 2 e 5)
    cells[8 * 9 + 2] = 'X';
    cells[8 * 9 + 5] = 'X';

    const state = makeBoardWith({
      cells,
      miniBoards,
      activeBoard: 8,
      currentTurn: 'X',
    });

    const res = applyMove(state, 8, 8, 'X');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.nextState.miniBoards[8]).toBe('X');
    expect(res.nextState.winner).toBe('X');
    expect(res.nextState.winningLine).toEqual([0, 4, 8]);
    expect(res.nextState.status).toBe('finished');
  });

  it('encerra com empate geral quando todos os 9 mini-tabuleiros concluem sem 3 em linha', () => {
    const cells = createEmptyCells();
    const miniBoards = createEmptyMiniBoards();
    // Sem 3 em linha no tabuleiro principal:
    // X O X
    // O X X
    // O X O (mas deixamos o 8 aberto com X quase ganhando... vamos usar draw no 8!)
    // X O X / O O X / X _ O -> se 7 virar draw, não há linha
    miniBoards[0] = 'X';
    miniBoards[1] = 'O';
    miniBoards[2] = 'X';
    miniBoards[3] = 'O';
    miniBoards[4] = 'O';
    miniBoards[5] = 'X';
    miniBoards[6] = 'X';
    miniBoards[7] = '';
    miniBoards[8] = 'O';

    const pattern: ('X' | 'O' | '')[] = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', ''];
    pattern.forEach((v, i) => {
      cells[7 * 9 + i] = v;
    });

    const state = makeBoardWith({ cells, miniBoards, activeBoard: 7, currentTurn: 'X' });
    const res = applyMove(state, 7, 8, 'X');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.nextState.miniBoards[7]).toBe('draw');
    expect(res.nextState.winner).toBe('draw');
    expect(res.nextState.status).toBe('finished');
  });
});

describe('Papéis X/O e Placar do Dia', () => {
  it('mantém X e O fixos e alterna apenas quem inicia a partida na revanche', () => {
    const roles1 = assignRolesRandomly('kevin', 'iara', () => 0.2);
    expect(roles1).toEqual({ xPlayerId: 'kevin', oPlayerId: 'iara' });

    const roles2 = assignRolesRandomly('kevin', 'iara', () => 0.8);
    expect(roles2).toEqual({ xPlayerId: 'iara', oPlayerId: 'kevin' });

    // Se kevin (X) começou a 1ª partida, na revanche iara (O) começa mantendo o símbolo O
    const rematch1 = getNextStarterForRematch('kevin', roles1.xPlayerId, roles1.oPlayerId, 'kevin', 'iara');
    expect(rematch1).toEqual({ starterId: 'iara', currentTurn: 'O' });

    // Na partida seguinte, volta para kevin (X)
    const rematch2 = getNextStarterForRematch(rematch1.starterId, roles1.xPlayerId, roles1.oPlayerId, 'kevin', 'iara');
    expect(rematch2).toEqual({ starterId: 'kevin', currentTurn: 'X' });
  });

  it('mantém o placar através da meia-noite quando há jogadores online em sessão contínua e reseta quando estiveram offline', () => {
    const midnightCrossingMs = new Date('2026-12-03T03:15:00.000Z').getTime(); // 00:15 BRT em 2026-12-03
    const existing = {
      date: '2026-12-02',
      p1Wins: 2,
      p2Wins: 1,
      previousP1Wins: 1,
      previousP2Wins: 1,
      lastWinnerId: 'kevin',
      updatedAt: midnightCrossingMs - 20 * 60 * 1000, // 20 min atrás
    };

    const carriedOver = computeNextDailyScoreOnWin(
      existing,
      'iara',
      'kevin',
      'iara',
      {
        updatedAt: midnightCrossingMs,
        presence: { kevin: 'game', iara: 'game' },
        lastSeen: { kevin: midnightCrossingMs - 3000, iara: midnightCrossingMs - 2000 },
      },
      midnightCrossingMs
    );

    expect(carriedOver.date).toBe('2026-12-02');
    expect(carriedOver.p1Wins).toBe(2);
    expect(carriedOver.p2Wins).toBe(2);
    expect(carriedOver.previousP2Wins).toBe(1);

    const resetScore = computeNextDailyScoreOnWin(
      existing,
      'iara',
      'kevin',
      'iara',
      {
        updatedAt: midnightCrossingMs,
        presence: { kevin: 'offline', iara: 'offline' },
        lastSeen: { kevin: midnightCrossingMs - 120_000, iara: midnightCrossingMs - 120_000 },
      },
      midnightCrossingMs
    );

    expect(resetScore.date).toBe('2026-12-03');
    expect(resetScore.p1Wins).toBe(0);
    expect(resetScore.p2Wins).toBe(1);
  });
});
