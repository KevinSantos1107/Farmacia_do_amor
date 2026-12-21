/**
 * ConfirmResetModal.tsx
 *
 * Wrapper padronizado que reutiliza o ConfirmModal único do sistema.
 */

import { RotateCcw } from 'lucide-react';
import { ConfirmModal } from '../../../shared/ui/ConfirmModal';

interface ConfirmResetModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  title?: string;
  description?: string;
}

export function ConfirmResetModal({
  isOpen,
  onConfirm,
  onCancel,
  title = 'Recomeçar o devocional de hoje?',
  description = 'Os sentimentos registrados de hoje serão limpos para que vocês possam preencher novamente do zero.',
}: ConfirmResetModalProps) {
  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onCancel}
      onConfirm={onConfirm}
      variant="warning"
      icon={<RotateCcw className="w-5 h-5" />}
      title={title}
      message={description}
      confirmText="Sim, recomeçar"
      cancelText="Cancelar"
    />
  );
}
