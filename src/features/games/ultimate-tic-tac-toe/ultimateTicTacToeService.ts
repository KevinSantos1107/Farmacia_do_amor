/**
 * src/features/games/ultimate-tic-tac-toe/ultimateTicTacToeService.ts
 *
 * Serviço Firestore para o Jogo da Velha Supremo com transações atômicas
 * para atribuição de papéis (X/O), validação de jogadas, revanche e reconexão.
 */

import {
  runTransaction,
  updateDoc,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../../../services/firebase/config';
import { siteDoc } from '../../../services/firestore/paths';
import { subscribeSharedDoc } from '../../../services/firestore/sharedDocSubscription';
import { ensurePlayerLink } from '../../auth/playerLinkSync';
import type { SyncPresenceDoc, SyncPresenceState } from '../sync/components/SyncPresenceBeacon';
import {
  applyMove,
  assignRolesRandomly,
  computeNextDailyScoreOnWin,
  createEmptyCells,
  createEmptyMiniBoards,
  getNextStarterForRematch,
  normalizeBoardArrays,
} from './gameLogic';
import type {
  PlayerSymbol,
  UltimateTTTBoardState,
  UltimateTTTRoom,
} from './types';

const COLLECTION_NAME = 'ultimate_ttt_rooms';

export function subscribeToUltimateTTTRoom(
  roomId: string,
  siteId: string | undefined,
  onUpdate: (room: UltimateTTTRoom | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  return subscribeSharedDoc<UltimateTTTRoom>(docRef, onUpdate, (err) => {
    console.warn('Erro ao escutar sala do Jogo da Velha Supremo:', err);
    if (onError) onError(err);
  });
}

function buildFreshLobbyDoc(
  roomId: string,
  p1Id: string,
  p2Id: string,
  hostId: string,
  roles: { xPlayerId: string | null; oPlayerId: string | null }
): Omit<UltimateTTTRoom, 'updatedAt'> & { updatedAt: ReturnType<typeof serverTimestamp> } {
  return {
    roomId,
    p1Id,
    p2Id,
    status: 'lobby',
    hostId,
    inviteExpiresAt: null,
    xPlayerId: roles.xPlayerId,
    oPlayerId: roles.oPlayerId,
    starterId: roles.xPlayerId,
    cells: createEmptyCells(),
    miniBoards: createEmptyMiniBoards(),
    activeBoard: -1,
    currentTurn: 'X',
    winner: '',
    winningLine: null,
    lastMove: null,
    moveCount: 0,
    roundNumber: 1,
    rematchReady: {},
    endGameProposal: null,
    leftBy: null,
    leftAt: null,
    updatedAt: serverTimestamp(),
  };
}

/**
 * Garante atomicamente que a sala exista e sorteia X/O quando os papéis ainda
 * não estiverem atribuídos (evita condição de corrida entre os dois parceiros).
 */
export async function ensureLobbyRoles(
  roomId: string,
  p1Id: string,
  p2Id: string,
  hostId: string,
  siteId?: string
): Promise<void> {
  await ensurePlayerLink();
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);

  await runTransaction(db, async (t) => {
    const snap = await t.get(docRef);
    if (!snap.exists()) {
      const roles = assignRolesRandomly(p1Id, p2Id);
      t.set(docRef, buildFreshLobbyDoc(roomId, p1Id, p2Id, hostId, roles));
      return;
    }

    const data = snap.data() as Partial<UltimateTTTRoom>;
    const hasValidRoles =
      (data.xPlayerId === p1Id && data.oPlayerId === p2Id) ||
      (data.xPlayerId === p2Id && data.oPlayerId === p1Id);

    if (!hasValidRoles && (!data.status || data.status === 'lobby')) {
      const roles = assignRolesRandomly(p1Id, p2Id);
      t.update(docRef, {
        xPlayerId: roles.xPlayerId,
        oPlayerId: roles.oPlayerId,
        updatedAt: serverTimestamp(),
      });
    }
  });
}

/**
 * Permite ao jogador escolher X ou O no lobby de forma atômica no Firestore.
 */
export async function choosePlayerSymbol(
  roomId: string,
  playerId: string,
  symbol: PlayerSymbol,
  p1Id: string,
  p2Id: string,
  siteId?: string
): Promise<void> {
  await ensurePlayerLink();
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  const partnerId = playerId === p1Id ? p2Id : p1Id;
  const xPlayerId = symbol === 'X' ? playerId : partnerId;
  const oPlayerId = symbol === 'X' ? partnerId : playerId;

  await runTransaction(db, async (t) => {
    const snap = await t.get(docRef);
    if (!snap.exists()) {
      t.set(docRef, buildFreshLobbyDoc(roomId, p1Id, p2Id, playerId, { xPlayerId, oPlayerId }));
      return;
    }

    const data = snap.data() as Partial<UltimateTTTRoom>;
    if (data.status === 'playing') return;

    t.update(docRef, {
      xPlayerId,
      oPlayerId,
      updatedAt: serverTimestamp(),
    });
  });
}

/**
 * Inicia a partida diretamente (se o parceiro já estiver na sala) ou envia convite.
 * Preserva os símbolos X/O escolhidos (ou sorteia caso ainda não existam).
 */
export async function startMatchOrInvite(
  roomId: string,
  hostId: string,
  partnerPresence: SyncPresenceState,
  p1Id: string,
  p2Id: string,
  siteId?: string
): Promise<void> {
  if (partnerPresence === 'offline') {
    throw new Error('Aguarde o parceiro ficar online para iniciar a partida.');
  }

  await ensurePlayerLink();
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  const needsInvite = partnerPresence === 'site';

  await runTransaction(db, async (t) => {
    const snap = await t.get(docRef);
    const existing = snap.exists() ? (snap.data() as Partial<UltimateTTTRoom>) : null;
    const isActiveInvite =
      existing?.status === 'inviting' &&
      (!existing.inviteExpiresAt || existing.inviteExpiresAt > Date.now());

    if (existing?.status === 'playing' || isActiveInvite) {
      return;
    }

    const hasValidRoles =
      existing &&
      ((existing.xPlayerId === p1Id && existing.oPlayerId === p2Id) ||
        (existing.xPlayerId === p2Id && existing.oPlayerId === p1Id));

    const roles = hasValidRoles
      ? { xPlayerId: existing!.xPlayerId!, oPlayerId: existing!.oPlayerId! }
      : assignRolesRandomly(p1Id, p2Id);

    const starterId = roles.xPlayerId;
    const payload = {
      roomId,
      p1Id,
      p2Id,
      hostId,
      status: needsInvite ? ('inviting' as const) : ('playing' as const),
      inviteExpiresAt: needsInvite ? Date.now() + 60_000 : null,
      xPlayerId: roles.xPlayerId,
      oPlayerId: roles.oPlayerId,
      starterId,
      cells: createEmptyCells(),
      miniBoards: createEmptyMiniBoards(),
      activeBoard: -1,
      currentTurn: 'X' as const,
      winner: '' as const,
      winningLine: null,
      lastMove: null,
      moveCount: 0,
      roundNumber: existing?.roundNumber ? existing.roundNumber : 1,
      rematchReady: {},
      endGameProposal: null,
      leftBy: null,
      leftAt: null,
      updatedAt: serverTimestamp(),
    };

    if (!snap.exists()) {
      t.set(docRef, payload);
    } else {
      t.update(docRef, payload);
    }
  });
}

export async function cancelInvite(roomId: string, siteId?: string): Promise<void> {
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  await runTransaction(db, async (t) => {
    const snap = await t.get(docRef);
    if (!snap.exists()) return;
    if (snap.data().status !== 'inviting') return;
    t.update(docRef, {
      status: 'lobby',
      inviteExpiresAt: null,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function acceptInvite(
  roomId: string,
  p1Id: string,
  p2Id: string,
  siteId?: string
): Promise<void> {
  await ensurePlayerLink();
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  await runTransaction(db, async (t) => {
    const snap = await t.get(docRef);
    if (!snap.exists()) return;
    const data = snap.data() as Partial<UltimateTTTRoom>;
    if (data.status !== 'inviting') return;

    const hasValidRoles =
      (data.xPlayerId === p1Id && data.oPlayerId === p2Id) ||
      (data.xPlayerId === p2Id && data.oPlayerId === p1Id);
    const roles = hasValidRoles
      ? { xPlayerId: data.xPlayerId!, oPlayerId: data.oPlayerId! }
      : assignRolesRandomly(p1Id, p2Id);

    t.update(docRef, {
      status: 'playing',
      inviteExpiresAt: null,
      xPlayerId: roles.xPlayerId,
      oPlayerId: roles.oPlayerId,
      leftBy: null,
      leftAt: null,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function rejectInvite(roomId: string, siteId?: string): Promise<void> {
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  await runTransaction(db, async (t) => {
    const snap = await t.get(docRef);
    if (!snap.exists()) return;
    if (snap.data().status !== 'inviting') return;
    t.update(docRef, {
      status: 'lobby',
      inviteExpiresAt: null,
      updatedAt: serverTimestamp(),
    });
  });
}

/**
 * Executa uma jogada de forma atômica no Firestore via runTransaction.
 * Valida turno, papel, célula vazia, mini-tabuleiro permitido e atualiza o placar em caso de vitória.
 */
export async function submitMoveTransaction(
  roomId: string,
  playerId: string,
  board: number,
  cell: number,
  expectedMoveCount: number,
  p1Id: string,
  p2Id: string,
  siteId?: string
): Promise<{ success: boolean; error?: string }> {
  await ensurePlayerLink();
  const roomRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  const presenceRef = siteDoc('sync_presence', roomId, siteId);

  try {
    let txError: string | null = null;

    await runTransaction(db, async (t) => {
      const [roomSnap, presenceSnap] = await Promise.all([
        t.get(roomRef),
        t.get(presenceRef),
      ]);

      if (!roomSnap.exists()) {
        txError = 'Sala não encontrada.';
        return;
      }

      const data = roomSnap.data() as UltimateTTTRoom;
      if (data.status !== 'playing') {
        txError = 'A partida não está em andamento.';
        return;
      }

      if ((data.moveCount ?? 0) !== expectedMoveCount) {
        txError = 'O tabuleiro foi atualizado. Sincronizando jogada...';
        return;
      }

      const mySymbol =
        data.xPlayerId === playerId ? 'X' : data.oPlayerId === playerId ? 'O' : null;
      if (!mySymbol) {
        txError = 'Papel do jogador não atribuído.';
        return;
      }

      const { cells, miniBoards } = normalizeBoardArrays(data.cells, data.miniBoards);
      const currentState: UltimateTTTBoardState = {
        status: data.status,
        cells,
        miniBoards,
        activeBoard: typeof data.activeBoard === 'number' ? data.activeBoard : -1,
        currentTurn: data.currentTurn,
        winner: data.winner || '',
        winningLine: data.winningLine || null,
        lastMove: data.lastMove || null,
        moveCount: data.moveCount ?? 0,
      };

      const result = applyMove(currentState, board, cell, mySymbol);
      if (!result.ok) {
        txError = result.reason;
        return;
      }

      const next = result.nextState;
      const updatePayload: Record<string, unknown> = {
        cells: next.cells,
        miniBoards: next.miniBoards,
        activeBoard: next.activeBoard,
        currentTurn: next.currentTurn,
        winner: next.winner,
        winningLine: next.winningLine,
        lastMove: next.lastMove,
        moveCount: next.moveCount,
        status: next.status,
        updatedAt: serverTimestamp(),
      };

      if (next.status === 'finished' && (next.winner === 'X' || next.winner === 'O')) {
        const winnerPlayerId = next.winner === 'X' ? data.xPlayerId : data.oPlayerId;
        if (winnerPlayerId) {
          const presenceData = presenceSnap.exists()
            ? (presenceSnap.data() as SyncPresenceDoc)
            : null;
          updatePayload.dailyScore = computeNextDailyScoreOnWin(
            data.dailyScore,
            winnerPlayerId,
            p1Id,
            p2Id,
            presenceData
          );
        }
      }

      t.update(roomRef, updatePayload);
    });

    if (txError) {
      return { success: false, error: txError };
    }
    return { success: true };
  } catch (err: unknown) {
    console.warn('Erro ao enviar jogada no Jogo da Velha Supremo:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Erro ao sincronizar jogada.',
    };
  }
}

export async function leaveGameRoom(
  roomId: string,
  leaverId: string,
  status?: string,
  siteId?: string
): Promise<void> {
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  try {
    if (status === 'lobby' || status === 'finished') {
      await updateDoc(docRef, {
        status: 'lobby',
        rematchReady: {},
        leftBy: null,
        leftAt: null,
        updatedAt: serverTimestamp(),
      });
      return;
    }
    await updateDoc(docRef, {
      leftBy: leaverId,
      leftAt: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Erro ao sair da partida:', err);
  }
}

export async function returnToGameRoom(roomId: string, siteId?: string): Promise<void> {
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  try {
    await updateDoc(docRef, {
      leftBy: null,
      leftAt: null,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Erro ao retornar à partida:', err);
  }
}

export async function forceEndGameRoom(
  roomId: string,
  p1Id: string,
  p2Id: string,
  siteId?: string
): Promise<void> {
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  try {
    await runTransaction(db, async (t) => {
      const snap = await t.get(docRef);
      if (!snap.exists()) return;
      const data = snap.data() as Partial<UltimateTTTRoom>;
      const hasValidRoles =
        (data.xPlayerId === p1Id && data.oPlayerId === p2Id) ||
        (data.xPlayerId === p2Id && data.oPlayerId === p1Id);
      const roles = hasValidRoles
        ? { xPlayerId: data.xPlayerId!, oPlayerId: data.oPlayerId! }
        : assignRolesRandomly(p1Id, p2Id);
      t.update(docRef, {
        status: 'lobby',
        inviteExpiresAt: null,
        xPlayerId: roles.xPlayerId,
        oPlayerId: roles.oPlayerId,
        starterId: roles.xPlayerId,
        cells: createEmptyCells(),
        miniBoards: createEmptyMiniBoards(),
        activeBoard: -1,
        currentTurn: 'X',
        winner: '',
        winningLine: null,
        lastMove: null,
        moveCount: 0,
        rematchReady: {},
        endGameProposal: null,
        leftBy: null,
        leftAt: null,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    console.warn('Erro ao encerrar partida:', err);
  }
}

export async function proposeEndGameRoom(
  roomId: string,
  playerId: string,
  siteId?: string
): Promise<void> {
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  await updateDoc(docRef, {
    endGameProposal: { by: playerId },
    updatedAt: serverTimestamp(),
  });
}

export async function acceptEndGameRoom(
  roomId: string,
  p1Id: string,
  p2Id: string,
  siteId?: string
): Promise<void> {
  await forceEndGameRoom(roomId, p1Id, p2Id, siteId);
}

export async function rejectEndGameRoom(roomId: string, siteId?: string): Promise<void> {
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  await updateDoc(docRef, {
    endGameProposal: null,
    updatedAt: serverTimestamp(),
  });
}

export async function markRematchReady(
  roomId: string,
  playerId: string,
  siteId?: string
): Promise<void> {
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);
  await updateDoc(docRef, {
    [`rematchReady.${playerId}`]: true,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Reinicia o tabuleiro para a revanche mantendo X e O escolhidos,
 * alternando apenas quem começa a partida (starterId).
 */
export async function triggerRematchReset(
  roomId: string,
  p1Id: string,
  p2Id: string,
  siteId?: string
): Promise<{ success: boolean; error?: string }> {
  await ensurePlayerLink();
  const docRef = siteDoc(COLLECTION_NAME, roomId, siteId);

  try {
    await runTransaction(db, async (t) => {
      const snap = await t.get(docRef);
      if (!snap.exists()) return;
      const data = snap.data() as UltimateTTTRoom;
      if (data.status !== 'finished') return;
      if (!data.rematchReady?.[p1Id] || !data.rematchReady?.[p2Id]) return;

      const hasValidRoles =
        (data.xPlayerId === p1Id && data.oPlayerId === p2Id) ||
        (data.xPlayerId === p2Id && data.oPlayerId === p1Id);
      const roles = hasValidRoles
        ? { xPlayerId: data.xPlayerId!, oPlayerId: data.oPlayerId! }
        : assignRolesRandomly(p1Id, p2Id);

      const { starterId, currentTurn } = getNextStarterForRematch(
        data.starterId,
        roles.xPlayerId,
        roles.oPlayerId,
        p1Id,
        p2Id
      );
      const nextRound = (typeof data.roundNumber === 'number' ? data.roundNumber : 1) + 1;

      t.update(docRef, {
        status: 'playing',
        xPlayerId: roles.xPlayerId,
        oPlayerId: roles.oPlayerId,
        starterId,
        cells: createEmptyCells(),
        miniBoards: createEmptyMiniBoards(),
        activeBoard: -1,
        currentTurn,
        winner: '',
        winningLine: null,
        lastMove: null,
        moveCount: 0,
        roundNumber: nextRound,
        rematchReady: {},
        endGameProposal: null,
        leftBy: null,
        leftAt: null,
        updatedAt: serverTimestamp(),
      });
    });
    return { success: true };
  } catch (err: unknown) {
    console.warn('Erro ao iniciar revanche:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Erro ao iniciar revanche.',
    };
  }
}
