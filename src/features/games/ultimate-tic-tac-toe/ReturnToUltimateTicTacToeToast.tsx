import { useState, useEffect, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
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
import { ActionToastCard, ToastMotion } from '../../../shared/ui/Toast';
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

  const siteId = getCurrentSiteId();

  return (
    <AnimatePresence>
      {shouldShow && (
        <ToastMotion
          motionKey="uttt-return-toast"
          from="bottom"
          className="fixed bottom-5 right-1/2 translate-x-1/2 sm:right-5 sm:translate-x-0 z-50"
        >
          <ActionToastCard
            icon={<Grid3X3 className="w-4 h-4" />}
            title="Partida em andamento"
            description={`Jogo da Velha Supreme com ${partnerDisplayName}`}
            secondaryAction={{
              label: 'Abandonar',
              icon: <LogOut className="w-3.5 h-3.5" />,
              variant: 'danger',
              onClick: () => {
                void forceEndGameRoom(roomId, p1Id, p2Id, siteId);
              },
            }}
            primaryAction={{
              label: 'Retornar',
              icon: <Play className="w-3.5 h-3.5" />,
              onClick: async () => {
                await returnToGameRoom(roomId, siteId);
                navigate('/ultimate-tic-tac-toe');
              },
            }}
          />
        </ToastMotion>
      )}
    </AnimatePresence>
  );
}
