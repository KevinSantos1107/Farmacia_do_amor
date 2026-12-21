import { AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { useWordDuel } from './useWordDuel';
import { Swords, LogOut, Play } from 'lucide-react';
import { useModalsStore } from '../../../store/useModalsStore';
import { ActionToastCard, ToastMotion } from '../../../shared/ui/Toast';

export function ReturnToWordDuelToast() {
  const navigate = useNavigate();
  const location = useLocation();
  const { room, isPlayer, myPlayerId, partnerDisplayName, forceEndGame, returnToGame } = useWordDuel();
  const { activeModal } = useModalsStore();

  const isInWordDuelRoute = location.pathname === '/word-duel' || location.pathname === '/duelo';
  const isGameActive = room?.status === 'waiting_words' || room?.status === 'dueling';
  const shouldShow = isPlayer && room?.leftBy === myPlayerId && isGameActive && !isInWordDuelRoute && activeModal !== 'word-duel';

  return (
    <AnimatePresence>
      {shouldShow && (
        <ToastMotion
          motionKey="word-duel-return-toast"
          from="bottom"
          className="fixed bottom-5 right-1/2 translate-x-1/2 sm:right-5 sm:translate-x-0 z-50"
        >
          <ActionToastCard
            icon={<Swords className="w-4 h-4" />}
            title="Duelo em andamento"
            description={`Duelo de Palavras com ${partnerDisplayName}`}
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
              onClick: async () => {
                await returnToGame();
                navigate('/word-duel');
              },
            }}
          />
        </ToastMotion>
      )}
    </AnimatePresence>
  );
}
