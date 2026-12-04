import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { Grid3X3, LogOut, Play } from 'lucide-react';
import { getCurrentSiteId } from '../../../services/firestore/paths';
import {
  forceEndGameRoom,
  returnToGameRoom,
  subscribeToUltimateTTTRoom,
} from './ultimateTicTacToeService';
import { useSiteConfigStore } from '../../../store/siteConfigStore';
import { usePlayerIdentityStore } from '../../../store/usePlayerIdentityStore';
import { getPlayerIds, getPlayerDisplayName } from '../../auth/playerIds';
import { useModalsStore } from '../../../store/useModalsStore';
import type { UltimateTTTRoom } from './types';

export function ReturnToUltimateTicTacToeToast() {
  const navigate = useNavigate();
  const location = useLocation();
  const config = useSiteConfigStore((s) => s.config);
  const myPlayerId = usePlayerIdentityStore((s) => s.player);
  const uid = usePlayerIdentityStore((s) => s.uid);
  const { activeModal } = useModalsStore();

  const { p1Id, p2Id } = useMemo(() => getPlayerIds(config), [config]);
  const roomId = `${p1Id}_${p2Id}`;
  const isPlayer = myPlayerId === p1Id || myPlayerId === p2Id;
  const partnerId = myPlayerId === p1Id ? p2Id : p1Id;
  const partnerDisplayName = getPlayerDisplayName(partnerId, config);

  const [room, setRoom] = useState<UltimateTTTRoom | null>(null);

  useEffect(() => {
    if (!isPlayer || !uid || !roomId) return;
    const siteId = getCurrentSiteId();
    return subscribeToUltimateTTTRoom(roomId, siteId, (updatedRoom) => {
      setRoom(updatedRoom);
    });
  }, [isPlayer, uid, roomId]);

  const isInRoute =
    location.pathname === '/ultimate-tic-tac-toe' ||
    location.pathname === '/velha-suprema' ||
    location.pathname === '/jogo-da-velha';
  const isGameActive = room?.status === 'playing';
  const shouldShow =
    isPlayer &&
    room?.leftBy === myPlayerId &&
    isGameActive &&
    !isInRoute &&
    activeModal !== 'ultimate-tic-tac-toe';

  if (!shouldShow) return null;

  const siteId = getCurrentSiteId();

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 50, scale: 0.9 }}
        className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 p-4 bg-theme-card-bg border border-theme-primary/40 rounded-2xl shadow-2xl w-80 backdrop-blur-xl"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Grid3X3 className="w-4 h-4 text-theme-primary" />
            <div>
              <h4 className="text-theme-text font-bold text-sm">Partida em andamento</h4>
              <p className="text-theme-text-secondary text-xs mt-0.5">
                Jogo da Velha Supreme com {partnerDisplayName}
              </p>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              void forceEndGameRoom(roomId, p1Id, p2Id, siteId);
            }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-theme-secondary bg-theme-secondary/10 hover:bg-theme-secondary/20 transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Abandonar
          </button>
          <button
            type="button"
            onClick={async () => {
              await returnToGameRoom(roomId, siteId);
              navigate('/ultimate-tic-tac-toe');
            }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-theme-bg bg-theme-primary hover:opacity-90 shadow-lg transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Retornar
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
