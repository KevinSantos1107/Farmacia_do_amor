import { useNavigate } from 'react-router-dom';
import { UltimateTicTacToeModal } from '../../modals/UltimateTicTacToeModal';
import { safeCloseOverlay } from '../../../shared/utils/overlayNavigation';

export default function UltimateTicTacToePage() {
  const navigate = useNavigate();

  return (
    <UltimateTicTacToeModal
      isOpen={true}
      onClose={() => safeCloseOverlay(navigate)}
    />
  );
}
