/**
 * src/features/games/ultimate-tic-tac-toe/useUltimateTicTacToeStore.ts
 *
 * Estado Zustand para o Jogo da Velha Supremo, incluindo reconciliação
 * de jogadas otimistas com o estado autoritativo do Firestore.
 */

import { create } from 'zustand';
import type { SyncPresenceState } from '../sync/components/SyncPresenceBeacon';
import type { UltimateTTTBoardState, UltimateTTTRoom } from './types';

interface UltimateTTTStoreState {
  room: UltimateTTTRoom | null;
  loading: boolean;
  isSubmitting: boolean;
  errorMsg: string | null;
  partnerPresence: SyncPresenceState;
  optimisticBoard: UltimateTTTBoardState | null;

  setRoom: (room: UltimateTTTRoom | null) => void;
  setLoading: (loading: boolean) => void;
  setIsSubmitting: (submitting: boolean) => void;
  setErrorMsg: (msg: string | null) => void;
  setPartnerPresence: (presence: SyncPresenceState) => void;
  setOptimisticBoard: (board: UltimateTTTBoardState | null) => void;
  resetStore: () => void;
}

export const useUltimateTicTacToeStore = create<UltimateTTTStoreState>((set) => ({
  room: null,
  loading: true,
  isSubmitting: false,
  errorMsg: null,
  partnerPresence: 'offline',
  optimisticBoard: null,

  setRoom: (room) =>
    set((state) => {
      // Reconcilia estado otimista assim que o servidor alcançar ou ultrapassar o moveCount otimista,
      // ou se a partida saiu de 'playing'.
      let nextOptimistic = state.optimisticBoard;
      if (nextOptimistic) {
        if (
          !room ||
          room.status !== 'playing' ||
          (room.moveCount ?? 0) >= nextOptimistic.moveCount
        ) {
          nextOptimistic = null;
        }
      }
      return {
        room,
        loading: false,
        optimisticBoard: nextOptimistic,
      };
    }),

  setLoading: (loading) => set({ loading }),
  setIsSubmitting: (isSubmitting) => set({ isSubmitting }),
  setErrorMsg: (errorMsg) => set({ errorMsg }),
  setPartnerPresence: (partnerPresence) => set({ partnerPresence }),
  setOptimisticBoard: (optimisticBoard) => set({ optimisticBoard }),
  resetStore: () =>
    set({
      room: null,
      loading: true,
      isSubmitting: false,
      errorMsg: null,
      partnerPresence: 'offline',
      optimisticBoard: null,
    }),
}));
