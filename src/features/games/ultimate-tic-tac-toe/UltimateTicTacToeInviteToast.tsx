import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Grid3X3, X, Check } from 'lucide-react';
import { getCurrentSiteId } from '../../../services/firestore/paths';
import {
  acceptInvite,
  rejectInvite,
  subscribeToUltimateTTTRoom,
} from './ultimateTicTacToeService';
import { useSiteConfigStore } from '../../../store/siteConfigStore';
import { usePlayerIdentityStore } from '../../../store/usePlayerIdentityStore';
import { getPlayerIds, getPlayerDisplayName } from '../../auth/playerIds';
import { getTopToastOffset } from '../../../shared/utils/safeArea';
import type { UltimateTTTRoom } from './types';

export function UltimateTicTacToeInviteToast() {
  const navigate = useNavigate();
  const config = useSiteConfigStore((s) => s.config);
  const myPlayerId = usePlayerIdentityStore((s) => s.player);
  const uid = usePlayerIdentityStore((s) => s.uid);

  const { p1Id, p2Id } = useMemo(() => getPlayerIds(config), [config]);
  const roomId = `${p1Id}_${p2Id}`;
  const isPlayer = myPlayerId === p1Id || myPlayerId === p2Id;
  const isP1 = myPlayerId === p1Id;
  const partnerId = isP1 ? p2Id : p1Id;
  const partnerName = getPlayerDisplayName(partnerId, config);

  const [room, setRoom] = useState<UltimateTTTRoom | null>(null);
  const [topOffset, setTopOffset] = useState(() => getTopToastOffset());

  useEffect(() => {
    if (!isPlayer || !uid || !roomId) return;
    const siteId = getCurrentSiteId();
    return subscribeToUltimateTTTRoom(roomId, siteId, (updatedRoom) => {
      setRoom(updatedRoom);
    });
  }, [isPlayer, uid, roomId]);

  useEffect(() => {
    const updateOffset = () => setTopOffset(getTopToastOffset());
    window.addEventListener('resize', updateOffset);
    window.addEventListener('orientationchange', updateOffset);
    return () => {
      window.removeEventListener('resize', updateOffset);
      window.removeEventListener('orientationchange', updateOffset);
    };
  }, []);

  const isInvited =
    isPlayer &&
    room?.status === 'inviting' &&
    room.hostId !== myPlayerId;

  const handleAccept = async () => {
    navigate('/ultimate-tic-tac-toe');
    const siteId = getCurrentSiteId();
    try {
      await acceptInvite(roomId, p1Id, p2Id, siteId);
    } catch {
      // ignora caso o convite tenha expirado entre o clique e o update
    }
  };

  const handleReject = async () => {
    const siteId = getCurrentSiteId();
    try {
      await rejectInvite(roomId, siteId);
    } catch {
      // best-effort
    }
  };

  return (
    <AnimatePresence>
      {isInvited && (
        <motion.div
          key="uttt-invite-toast"
          initial={{ opacity: 0, y: -50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -50, scale: 0.9 }}
          style={{ top: topOffset }}
          className="fixed left-1/2 -translate-x-1/2 z-50 flex flex-col gap-3 p-4 bg-theme-card-bg border border-theme-primary/50 rounded-2xl shadow-2xl w-80 backdrop-blur-xl"
        >
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-theme-primary/20 text-theme-primary flex items-center justify-center shrink-0">
              <Grid3X3 className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-theme-text font-bold text-sm">Jogo da Velha Supreme!</h4>
              <p className="text-theme-text-secondary text-xs mt-0.5">
                {partnerName} te convidou para uma partida
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReject}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-theme-text-secondary bg-theme-bg/60 hover:bg-theme-bg transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Recusar
            </button>
            <button
              type="button"
              onClick={handleAccept}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-theme-bg bg-theme-primary hover:opacity-90 shadow-lg transition-all cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Aceitar
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
