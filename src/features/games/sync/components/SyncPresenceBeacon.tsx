import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { siteDoc } from '../../../../services/firestore/paths';
import { usePlayerIdentityStore } from '../../../../store/usePlayerIdentityStore';
import { useSiteConfigStore } from '../../../../store/siteConfigStore';
import { getPlayerIds } from '../../../auth/playerIds';
import { useModalsStore } from '../../../../store/useModalsStore';
import {
  getDailyScoreDateKey,
  isPresencePlayerOffline,
  PRESENCE_OFFLINE_THRESHOLD_MS,
} from '../../word-duel/dailyScore';
import type { WordDuelRoom } from '../../word-duel/types';
import type { UltimateTTTRoom } from '../../ultimate-tic-tac-toe/types';

export type SyncPresenceState = 'offline' | 'site' | 'game';
export type ActiveMultiplayerGame = 'sync' | 'word-duel' | 'ultimate-tic-tac-toe';

export interface SyncPresenceDoc {
  updatedAt: unknown;
  presence: Record<string, SyncPresenceState>;
  currentGame?: Record<string, ActiveMultiplayerGame | null>;
  lastSeen: Record<string, number>;
}

let lastActiveBeaconMs = 0;
let initialOpenDateKey: string | null = null;

/**
 * Retorna true se a aba atual do site está aberta continuamente desde antes da meia-noite.
 */
export function hasSiteSessionCrossedMidnight(): boolean {
  if (!initialOpenDateKey) return false;
  return initialOpenDateKey !== getDailyScoreDateKey();
}

/** Retorna qual jogo multiplayer está aberto no momento (Sincronia, Duelo ou Velha Suprema) */
function getActiveGameFromRoute(pathname: string, activeModal: string | null): ActiveMultiplayerGame | null {
  if (
    activeModal === 'sync' ||
    pathname === '/sync' ||
    pathname === '/sincronia'
  ) {
    return 'sync';
  }
  if (
    activeModal === 'word-duel' ||
    pathname === '/word-duel' ||
    pathname === '/duelo'
  ) {
    return 'word-duel';
  }
  if (
    activeModal === 'ultimate-tic-tac-toe' ||
    pathname === '/ultimate-tic-tac-toe' ||
    pathname === '/velha-suprema' ||
    pathname === '/jogo-da-velha'
  ) {
    return 'ultimate-tic-tac-toe';
  }
  return null;
}

export function SyncPresenceBeacon() {
  const player = usePlayerIdentityStore((s) => s.player);
  const config = useSiteConfigStore((s) => s.config);
  const { activeModal } = useModalsStore();
  const location = useLocation();

  useEffect(() => {
    if (!player || !config) return;
    const { p1Id, p2Id } = getPlayerIds(config);
    if (player !== p1Id && player !== p2Id) return;

    if (!initialOpenDateKey) {
      initialOpenDateKey = getDailyScoreDateKey();
    }

    const roomId = `${p1Id}_${p2Id}`;
    const ref = siteDoc('sync_presence', roomId);
    const duelRoomRef = siteDoc('word_duel_rooms', roomId);
    const utttRoomRef = siteDoc('ultimate_ttt_rooms', roomId);

    const activeGame = getActiveGameFromRoute(location.pathname, activeModal);
    const getStatus = (): SyncPresenceState => (activeGame ? 'game' : 'site');

    // IMPORTANT: Use nested objects (not dot-notation keys) so Firestore
    // merges them as sub-fields, not literal dot-in-key field names.
    const updatePresence = (status: SyncPresenceState) => {
      if (status !== 'offline') {
        lastActiveBeaconMs = Date.now();
      }
      const currentGameValue = status === 'offline' ? null : activeGame;
      setDoc(
        ref,
        {
          presence: { [player]: status },
          currentGame: { [player]: currentGameValue },
          lastSeen: { [player]: Date.now() },
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      ).catch(() => {});
    };

    // Ao abrir o site (ou despertar após >25s inativo), verifica se ambos os jogadores estavam
    // offline na virada do dia — só então zera o placar diário do Duelo de Palavras.
    const checkAndResetDailyScoreOnFreshOpen = async () => {
      const nowMs = Date.now();
      if (nowMs - lastActiveBeaconMs <= PRESENCE_OFFLINE_THRESHOLD_MS) {
        updatePresence(getStatus());
        return;
      }

      try {
        const presenceSnap = await getDoc(ref);
        const presenceData = presenceSnap.exists() ? (presenceSnap.data() as SyncPresenceDoc) : null;
        const p1Offline = isPresencePlayerOffline(
          presenceData?.presence?.[p1Id],
          presenceData?.lastSeen?.[p1Id],
          nowMs
        );
        const p2Offline = isPresencePlayerOffline(
          presenceData?.presence?.[p2Id],
          presenceData?.lastSeen?.[p2Id],
          nowMs
        );

        if (p1Offline && p2Offline) {
          const todayKey = getDailyScoreDateKey(new Date(nowMs));
          initialOpenDateKey = todayKey;

          const resetScorePayload = {
            date: todayKey,
            p1Wins: 0,
            p2Wins: 0,
            previousP1Wins: 0,
            previousP2Wins: 0,
            lastWinnerId: null,
            updatedAt: nowMs,
          };

          const [roomSnap, utttSnap] = await Promise.all([
            getDoc(duelRoomRef),
            getDoc(utttRoomRef),
          ]);
          if (roomSnap.exists()) {
            const roomData = roomSnap.data() as Partial<WordDuelRoom>;
            const score = roomData.dailyScore;
            if (score && score.date !== todayKey) {
              await updateDoc(duelRoomRef, { dailyScore: resetScorePayload });
            }
          }
          if (utttSnap.exists()) {
            const utttData = utttSnap.data() as Partial<UltimateTTTRoom>;
            const score = utttData.dailyScore;
            if (score && score.date !== todayKey) {
              await updateDoc(utttRoomRef, { dailyScore: resetScorePayload });
            }
          }
        }
      } catch {
        // best-effort: nunca impede a presença do site
      } finally {
        updatePresence(getStatus());
      }
    };

    void checkAndResetDailyScoreOnFreshOpen();

    const ticker = setInterval(() => {
      if (document.hidden || !navigator.onLine) return;
      updatePresence(getStatus());
    }, 8000);

    const handleHide = () => {
      lastActiveBeaconMs = 0;
      updatePresence('offline');
    };
    const handleVisibility = () => {
      if (!document.hidden) {
        void checkAndResetDailyScoreOnFreshOpen();
      }
    };

    // Se o usuário fecha ou recarrega a aba, desmarca imediatamente
    window.addEventListener('beforeunload', handleHide);
    window.addEventListener('pagehide', handleHide);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(ticker);
      window.removeEventListener('beforeunload', handleHide);
      window.removeEventListener('pagehide', handleHide);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [player, config, activeModal, location.pathname]);

  return null;
}
