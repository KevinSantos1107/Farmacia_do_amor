import { useRef, useState } from 'react';
import { Grid3X3, HelpCircle } from 'lucide-react';
import { FullScreenOverlay } from '../../shared/ui/FullScreenOverlay';
import { UltimateTicTacToeGame } from '../games/ultimate-tic-tac-toe/UltimateTicTacToeGame';
import { UltimateTicTacToeHelpModal } from '../games/ultimate-tic-tac-toe/UltimateTicTacToeHelpModal';

export function UltimateTicTacToeModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const leaveGameRef = useRef<(() => void) | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  const handleClose = () => {
    setShowHelp(false);
    if (leaveGameRef.current) {
      leaveGameRef.current();
    }
    onClose();
  };

  return (
    <>
      <FullScreenOverlay
        isOpen={isOpen}
        onClose={handleClose}
        title="Jogo da Velha Supreme"
        subtitle="Estratégia em 9 mini-tabuleiros"
        icon={<Grid3X3 className="w-6 h-6" />}
        fill
        actions={
          <button
            type="button"
            onClick={() => setShowHelp(true)}
            aria-label="Como jogar"
            title="Como jogar"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border border-theme-card-border bg-theme-card-bg/60 text-theme-text-secondary hover:text-theme-primary hover:border-theme-primary/60 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
          </button>
        }
      >
        <div className="w-full h-full min-h-0 flex flex-col items-center justify-center px-2 sm:px-6 md:px-8 py-1.5 sm:py-3 overflow-hidden">
          <div className="w-full h-full max-w-6xl flex flex-col flex-1 min-h-0">
            <UltimateTicTacToeGame
              onClose={onClose}
              registerLeaveGame={(fn) => {
                leaveGameRef.current = fn;
              }}
            />
          </div>
        </div>
      </FullScreenOverlay>

      <UltimateTicTacToeHelpModal
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
      />
    </>
  );
}
