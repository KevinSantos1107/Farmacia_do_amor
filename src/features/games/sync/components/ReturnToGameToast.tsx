import { AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSyncRoom } from '../useSyncRoom';
import { Heart, LogOut, Play } from 'lucide-react';
import { useModalsStore } from '../../../../store/useModalsStore';
import { ActionToastCard, ToastMotion } from '../../../../shared/ui/Toast';

export function ReturnToGameToast() {
  const navigate = useNavigate();
  const location = useLocation();
  const { room, isPlayer, player, partnerName, forceEndGame } = useSyncRoom();
  const { activeModal } = useModalsStore();

  const isInSyncRoute = location.pathname === '/sync' || location.pathname === '/sincronia';
  const isLeft = room?.status === 'playing' || room?.status === 'choosing' || room?.status === 'revealed';
  const shouldShow = isPlayer && room?.leftBy === player && isLeft && !isInSyncRoute && activeModal !== 'sync';

  return (
    <AnimatePresence>
      {shouldShow && (
        <ToastMotion
          motionKey="sync-return-toast"
          from="bottom"
          className="fixed bottom-5 right-1/2 translate-x-1/2 sm:right-5 sm:translate-x-0 z-50"
        >
          <ActionToastCard
            icon={<Heart className="w-4 h-4" />}
            title="Partida em andamento"
            description={`Sincronia com ${partnerName}`}
            secondaryAction={{
              label: 'Abandonar',
              icon: <LogOut className="w-3.5 h-3.5" />,
              variant: 'danger',
              onClick: () => {
                forceEndGame();
              },
            }}
            primaryAction={{
              label: 'Retornar',
              icon: <Play className="w-3.5 h-3.5" />,
              onClick: () => {
                navigate('/sync');
              },
            }}
          />
        </ToastMotion>
      )}
    </AnimatePresence>
  );
}
