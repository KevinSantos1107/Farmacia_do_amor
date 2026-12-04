/**
 * src/features/games/ultimate-tic-tac-toe/useUltimateTicTacToe.ts
 */

import { useEffect, useMemo, useCallback, useRef, useState } from 'react';
import { siteDoc, getCurrentSiteId } from '../../../services/firestore/paths';
import { subscribeSharedDoc } from '../../../services/firestore/sharedDocSubscription';
import { useSiteConfigStore } from '../../../store/siteConfigStore';
import { usePlayerIdentityStore } from '../../../store/usePlayerIdentityStore';
import { getPlayerIds, getPlayerDisplayName } from '../../auth/playerIds';
import {
  hasSiteSessionCrossedMidnight,
  type SyncPresenceDoc,
} from '../sync/components/SyncPresenceBeacon';
import {
  getDailyScoreDateKey,
  getMsUntilNextDailyReset,
  resolveEffectiveDailyScore,
} from '../word-duel/dailyScore';
import {
  applyMove,
  createEmptyCells,
  createEmptyMiniBoards,
  normalizeBoardArrays,
} from './gameLogic';
import {
  acceptEndGameRoom,
  acceptInvite,
  cancelInvite,
  choosePlayerSymbol,
  ensureLobbyRoles,
  forceEndGameRoom,
  leaveGameRoom,
  markRematchReady,
  proposeEndGameRoom,
  rejectEndGameRoom,
  rejectInvite,
  returnToGameRoom,
  startMatchOrInvite,
  submitMoveTransaction,
  subscribeToUltimateTTTRoom,
  triggerRematchReset,
} from './ultimateTicTacToeService';
import { useUltimateTicTacToeStore } from './useUltimateTicTacToeStore';
import type { PlayerSymbol, UltimateTTTBoardState } from './types';

export function useUltimateTicTacToe() {
  const config = useSiteConfigStore((s) => s.config);
  const myPlayerId = usePlayerIdentityStore((s) => s.player);
  const uid = usePlayerIdentityStore((s) => s.uid);
  const siteId = getCurrentSiteId();

  const { p1Id, p2Id } = useMemo(() => getPlayerIds(config), [config]);
  const roomId = `${p1Id}_${p2Id}`;

  const isPlayer = myPlayerId === p1Id || myPlayerId === p2Id;
  const isP1 = myPlayerId === p1Id;
  const partnerId = isP1 ? p2Id : p1Id;
  const myDisplayName = getPlayerDisplayName(myPlayerId, config);
  const partnerDisplayName = getPlayerDisplayName(partnerId, config);

  const p1Avatar =
    config?.couple?.partner1?.avatar ||
    (config?.couple?.partner1 as unknown as { avatarUrl?: string })?.avatarUrl;
  const p2Avatar =
    config?.couple?.partner2?.avatar ||
    (config?.couple?.partner2 as unknown as { avatarUrl?: string })?.avatarUrl;
  const playerAvatar = (isP1 ? p1Avatar : p2Avatar) || undefined;
  const partnerAvatar = (isP1 ? p2Avatar : p1Avatar) || undefined;

  const room = useUltimateTicTacToeStore((s) => s.room);
  const loading = useUltimateTicTacToeStore((s) => s.loading);
  const isSubmitting = useUltimateTicTacToeStore((s) => s.isSubmitting);
  const errorMsg = useUltimateTicTacToeStore((s) => s.errorMsg);
  const partnerPresence = useUltimateTicTacToeStore((s) => s.partnerPresence);
  const optimisticBoard = useUltimateTicTacToeStore((s) => s.optimisticBoard);

  const setRoom = useUltimateTicTacToeStore((s) => s.setRoom);
  const setLoading = useUltimateTicTacToeStore((s) => s.setLoading);
  const setIsSubmitting = useUltimateTicTacToeStore((s) => s.setIsSubmitting);
  const setErrorMsg = useUltimateTicTacToeStore((s) => s.setErrorMsg);
  const setPartnerPresence = useUltimateTicTacToeStore((s) => s.setPartnerPresence);
  const setOptimisticBoard = useUltimateTicTacToeStore((s) => s.setOptimisticBoard);

  const [todayKey, setTodayKey] = useState<string>(() => getDailyScoreDateKey());
  const [sessionCrossedMidnight, setSessionCrossedMidnight] = useState<boolean>(() =>
    hasSiteSessionCrossedMidnight()
  );

  const rematchResetTriggeredRef = useRef(false);
  const rolesInitAttemptedRef = useRef(false);

  // Detecta a virada da meia-noite com a tela aberta para manter o placar ativo enquanto jogam
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleNextReset = () => {
      const waitMs = getMsUntilNextDailyReset();
      timer = setTimeout(() => {
        setSessionCrossedMidnight(true);
        setTodayKey(getDailyScoreDateKey());
        scheduleNextReset();
      }, waitMs);
    };
    scheduleNextReset();
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  // Escuta em tempo real da sala (aguarda uid do Auth para evitar permission-denied prematuro)
  useEffect(() => {
    if (!isPlayer || !uid) return;

    const currentRoom = useUltimateTicTacToeStore.getState().room;
    if (!currentRoom || currentRoom.roomId !== roomId) {
      setLoading(true);
    }

    const fallbackTimer = setTimeout(() => {
      setLoading(false);
    }, 3500);

    const unsub = subscribeToUltimateTTTRoom(
      roomId,
      siteId,
      (updatedRoom) => {
        clearTimeout(fallbackTimer);
        setRoom(updatedRoom);
      },
      (err) => {
        clearTimeout(fallbackTimer);
        setLoading(false);
        const code = (err as { code?: string })?.code;
        if (code === 'permission-denied') {
          setErrorMsg('Sem permissão no Firestore. Verifique se as regras (firestore.rules) foram publicadas.');
        } else {
          setErrorMsg('Erro ao conectar à sala.');
        }
      }
    );
    return () => {
      clearTimeout(fallbackTimer);
      unsub();
    };
  }, [isPlayer, uid, roomId, siteId, setLoading, setRoom, setErrorMsg]);

  // Escuta presença compartilhada do parceiro
  useEffect(() => {
    if (!isPlayer || !uid) return;
    const presenceRef = siteDoc('sync_presence', roomId, siteId);
    return subscribeSharedDoc<SyncPresenceDoc>(presenceRef, (data) => {
      if (data) {
        const pStatus = data.presence?.[partnerId] || 'offline';
        const partnerGame = data.currentGame?.[partnerId];
        const lastSeen = data.lastSeen?.[partnerId] || 0;
        if (pStatus === 'offline' || Date.now() - lastSeen > 20_000) {
          setPartnerPresence('offline');
        } else if (pStatus === 'game' && partnerGame === 'ultimate-tic-tac-toe') {
          setPartnerPresence('game');
        } else {
          setPartnerPresence('site');
        }
      } else {
        setPartnerPresence('offline');
      }
    });
  }, [isPlayer, uid, partnerId, roomId, siteId, setPartnerPresence]);

  // Sorteio atômico de X e O no lobby assim que os dois entrarem (ou se não houver papéis válidos)
  const roomStatus = room?.status ?? 'lobby';
  const hasValidRoles =
    !!room &&
    ((room.xPlayerId === p1Id && room.oPlayerId === p2Id) ||
      (room.xPlayerId === p2Id && room.oPlayerId === p1Id));

  useEffect(() => {
    if (!isPlayer || loading) return;
    if (roomStatus !== 'lobby') {
      rolesInitAttemptedRef.current = false;
      return;
    }
    if (hasValidRoles) return;
    if (partnerPresence !== 'game' && room !== null) return;
    if (rolesInitAttemptedRef.current) return;

    rolesInitAttemptedRef.current = true;
    ensureLobbyRoles(roomId, p1Id, p2Id, myPlayerId, siteId).catch(() => {
      rolesInitAttemptedRef.current = false;
    });
  }, [
    isPlayer,
    loading,
    roomStatus,
    hasValidRoles,
    partnerPresence,
    room,
    roomId,
    p1Id,
    p2Id,
    myPlayerId,
    siteId,
  ]);

  // Expiração automática de convite
  const inviteExpiresAt = room?.inviteExpiresAt;
  const roomHostId = room?.hostId;
  useEffect(() => {
    if (roomStatus !== 'inviting' || roomHostId !== myPlayerId) return;
    if (!inviteExpiresAt) return;
    const delay = inviteExpiresAt - Date.now();
    const expire = () => {
      cancelInvite(roomId, siteId).catch(() => {});
    };
    if (delay <= 0) {
      expire();
      return;
    }
    const timer = setTimeout(expire, delay);
    return () => clearTimeout(timer);
  }, [roomStatus, inviteExpiresAt, roomHostId, myPlayerId, roomId, siteId]);

  const status = room?.status ?? 'lobby';
  const isInviting = status === 'inviting' && room?.hostId === myPlayerId;
  const isInvited = status === 'inviting' && room?.hostId !== myPlayerId;

  const mySymbol: PlayerSymbol | null = useMemo(() => {
    if (!room) return null;
    if (room.xPlayerId === myPlayerId) return 'X';
    if (room.oPlayerId === myPlayerId) return 'O';
    return null;
  }, [room, myPlayerId]);

  const partnerSymbol: PlayerSymbol | null = mySymbol === 'X' ? 'O' : mySymbol === 'O' ? 'X' : null;

  // Estado efetivo do tabuleiro (prioriza estado otimista enquanto Firestore sincroniza)
  const serverBoardState: UltimateTTTBoardState = useMemo(() => {
    if (!room) {
      return {
        status: 'lobby',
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
    const { cells, miniBoards } = normalizeBoardArrays(room.cells, room.miniBoards);
    return {
      status: room.status,
      cells,
      miniBoards,
      activeBoard: typeof room.activeBoard === 'number' ? room.activeBoard : -1,
      currentTurn: room.currentTurn === 'O' ? 'O' : 'X',
      winner: room.winner || '',
      winningLine: room.winningLine || null,
      lastMove: room.lastMove || null,
      moveCount: room.moveCount ?? 0,
    };
  }, [room]);

  const boardState = optimisticBoard ?? serverBoardState;
  const isMyTurn =
    boardState.status === 'playing' &&
    mySymbol !== null &&
    boardState.currentTurn === mySymbol;

  const myRematchReady = status === 'finished' && !!room?.rematchReady?.[myPlayerId];
  const partnerRematchReady = status === 'finished' && !!room?.rematchReady?.[partnerId];

  const allowMidnightCarryOver =
    sessionCrossedMidnight || hasSiteSessionCrossedMidnight() || partnerPresence !== 'offline';

  const dailyScore = useMemo(() => {
    const resolved = resolveEffectiveDailyScore(
      room?.dailyScore,
      p1Id,
      p2Id,
      todayKey,
      allowMidnightCarryOver
    );
    return {
      date: resolved.date,
      myWins: isP1 ? resolved.p1Wins : resolved.p2Wins,
      partnerWins: isP1 ? resolved.p2Wins : resolved.p1Wins,
      previousMyWins: isP1 ? resolved.previousP1Wins : resolved.previousP2Wins,
      previousPartnerWins: isP1 ? resolved.previousP2Wins : resolved.previousP1Wins,
      lastWinnerId: resolved.lastWinnerId,
    };
  }, [room?.dailyScore, p1Id, p2Id, todayKey, allowMidnightCarryOver, isP1]);

  // Ações
  const handleStartMatch = useCallback(async () => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await startMatchOrInvite(roomId, myPlayerId, partnerPresence, p1Id, p2Id, siteId);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') {
        setErrorMsg('Sem permissão no Firestore. Publique as regras atualizadas de firestore.rules.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Erro ao iniciar partida');
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [roomId, myPlayerId, partnerPresence, p1Id, p2Id, siteId, setIsSubmitting, setErrorMsg]);

  const handleCancelInvite = useCallback(async () => {
    await cancelInvite(roomId, siteId);
  }, [roomId, siteId]);

  const handleAcceptInvite = useCallback(async () => {
    await acceptInvite(roomId, p1Id, p2Id, siteId);
  }, [roomId, p1Id, p2Id, siteId]);

  const handleRejectInvite = useCallback(async () => {
    await rejectInvite(roomId, siteId);
  }, [roomId, siteId]);

  const chooseSymbol = useCallback(
    async (symbol: PlayerSymbol) => {
      if (!isPlayer) return;
      setErrorMsg(null);
      try {
        await choosePlayerSymbol(roomId, myPlayerId, symbol, p1Id, p2Id, siteId);
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code === 'permission-denied') {
          setErrorMsg('Sem permissão no Firestore. Publique as regras atualizadas de firestore.rules.');
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Erro ao escolher símbolo');
        }
      }
    },
    [isPlayer, roomId, myPlayerId, p1Id, p2Id, siteId, setErrorMsg]
  );

  const proposeEndGame = useCallback(async () => {
    try {
      await proposeEndGameRoom(roomId, myPlayerId, siteId);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao pedir encerramento');
    }
  }, [roomId, myPlayerId, siteId, setErrorMsg]);

  const acceptEndGame = useCallback(async () => {
    setOptimisticBoard(null);
    await acceptEndGameRoom(roomId, p1Id, p2Id, siteId);
  }, [roomId, p1Id, p2Id, siteId, setOptimisticBoard]);

  const rejectEndGame = useCallback(async () => {
    await rejectEndGameRoom(roomId, siteId);
  }, [roomId, siteId]);

  const leaveGame = useCallback(
    async (targetPlayerId?: string) => {
      await leaveGameRoom(roomId, targetPlayerId || myPlayerId, room?.status, siteId);
    },
    [roomId, myPlayerId, room?.status, siteId]
  );

  const forceEndGame = useCallback(async () => {
    setOptimisticBoard(null);
    await forceEndGameRoom(roomId, p1Id, p2Id, siteId);
  }, [roomId, p1Id, p2Id, siteId, setOptimisticBoard]);

  const returnToGame = useCallback(async () => {
    await returnToGameRoom(roomId, siteId);
  }, [roomId, siteId]);

  // Jogada com atualização otimista em 0ms + transação Firestore
  const makeMove = useCallback(
    async (board: number, cell: number): Promise<boolean> => {
      if (!isPlayer || !mySymbol || optimisticBoard !== null || isSubmitting) return false;
      if (serverBoardState.status !== 'playing' || serverBoardState.currentTurn !== mySymbol) {
        return false;
      }

      const applied = applyMove(serverBoardState, board, cell, mySymbol);
      if (!applied.ok) {
        setErrorMsg(applied.reason);
        return false;
      }

      setErrorMsg(null);
      setOptimisticBoard(applied.nextState);
      setIsSubmitting(true);

      const expectedMoveCount = serverBoardState.moveCount;
      const res = await submitMoveTransaction(
        roomId,
        myPlayerId,
        board,
        cell,
        expectedMoveCount,
        p1Id,
        p2Id,
        siteId
      );

      setIsSubmitting(false);
      if (!res.success) {
        // Reconcilia imediatamente voltando ao estado do servidor em caso de conflito
        setOptimisticBoard(null);
        if (res.error) setErrorMsg(res.error);
        return false;
      }

      return true;
    },
    [
      isPlayer,
      mySymbol,
      optimisticBoard,
      isSubmitting,
      serverBoardState,
      roomId,
      myPlayerId,
      p1Id,
      p2Id,
      siteId,
      setErrorMsg,
      setOptimisticBoard,
      setIsSubmitting,
    ]
  );

  // Limpa erro automaticamente após 2.5s
  useEffect(() => {
    if (!errorMsg) return;
    const t = setTimeout(() => setErrorMsg(null), 2500);
    return () => clearTimeout(t);
  }, [errorMsg, setErrorMsg]);

  // Detector de parceiro desconectado / dead tab durante partida ativa
  useEffect(() => {
    if (status !== 'playing') return;
    if (room?.leftBy) return;
    if (partnerPresence === 'offline') {
      const timer = setTimeout(() => {
        leaveGame(partnerId).catch(() => {});
      }, 20_000);
      return () => clearTimeout(timer);
    }
  }, [status, room?.leftBy, partnerPresence, leaveGame, partnerId]);

  // Ao fechar aba / descarregar janela do navegador ou desmontar a rota durante partida ativa
  const activePlayingRef = useRef(false);
  activePlayingRef.current = status === 'playing' && !room?.leftBy;
  const leaveGameRef = useRef(leaveGame);
  leaveGameRef.current = leaveGame;

  useEffect(() => {
    const handlePageHide = () => {
      if (activePlayingRef.current) {
        leaveGameRef.current();
      }
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      if (activePlayingRef.current) {
        leaveGameRef.current();
      }
    };
  }, []);

  // Revanche: quando ambos estiverem prontos, alterna X <-> O e reinicia o tabuleiro
  useEffect(() => {
    if (status !== 'finished') {
      rematchResetTriggeredRef.current = false;
      return;
    }
    if (!myRematchReady || !partnerRematchReady || rematchResetTriggeredRef.current) return;
    const designatedResetter = room?.hostId || p1Id;
    if (designatedResetter !== myPlayerId) return;

    rematchResetTriggeredRef.current = true;
    triggerRematchReset(roomId, p1Id, p2Id, siteId).then((res) => {
      if (!res.success) {
        rematchResetTriggeredRef.current = false;
        setErrorMsg(res.error || 'Erro ao iniciar revanche');
      }
    });
  }, [
    status,
    myRematchReady,
    partnerRematchReady,
    room?.hostId,
    p1Id,
    p2Id,
    myPlayerId,
    roomId,
    siteId,
    setErrorMsg,
  ]);

  const playAgain = useCallback(async (): Promise<boolean> => {
    if (myRematchReady) return true;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await markRematchReady(roomId, myPlayerId, siteId);
      if (partnerRematchReady && !rematchResetTriggeredRef.current) {
        rematchResetTriggeredRef.current = true;
        const res = await triggerRematchReset(roomId, p1Id, p2Id, siteId);
        if (!res.success) {
          rematchResetTriggeredRef.current = false;
          setErrorMsg(res.error || 'Erro ao iniciar revanche');
          return false;
        }
      }
      return true;
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao iniciar revanche');
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [
    myRematchReady,
    partnerRematchReady,
    roomId,
    myPlayerId,
    p1Id,
    p2Id,
    siteId,
    setIsSubmitting,
    setErrorMsg,
  ]);

  const winnerPlayerId = useMemo(() => {
    if (boardState.status !== 'finished') return null;
    if (boardState.winner === 'X') return room?.xPlayerId ?? null;
    if (boardState.winner === 'O') return room?.oPlayerId ?? null;
    return null;
  }, [boardState.status, boardState.winner, room?.xPlayerId, room?.oPlayerId]);

  return {
    roomId,
    myPlayerId,
    partnerId,
    p1Id,
    p2Id,
    isPlayer,
    myDisplayName,
    partnerDisplayName,
    playerAvatar,
    partnerAvatar,
    partnerPresence,
    isPartnerOnline: partnerPresence !== 'offline',
    room,
    status,
    isInviting,
    isInvited,
    loading,
    isSubmitting,
    errorMsg,
    mySymbol,
    partnerSymbol,
    boardState,
    isMyTurn,
    winnerPlayerId,
    isWinner: winnerPlayerId !== null && winnerPlayerId === myPlayerId,
    isDraw: boardState.status === 'finished' && boardState.winner === 'draw',
    myRematchReady,
    partnerRematchReady,
    dailyScore,
    endGameProposal: room?.endGameProposal || null,
    leftBy: room?.leftBy || null,
    leftAt: room?.leftAt || null,
    chooseSymbol,
    startMatch: handleStartMatch,
    cancelInvite: handleCancelInvite,
    acceptInvite: handleAcceptInvite,
    rejectInvite: handleRejectInvite,
    leaveGame,
    forceEndGame,
    proposeEndGame,
    acceptEndGame,
    rejectEndGame,
    returnToGame,
    makeMove,
    playAgain,
  };
}
