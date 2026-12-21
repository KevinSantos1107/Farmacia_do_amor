import { ConfirmModal as SharedConfirmModal } from '../../../shared/ui/ConfirmModal';
import type { ConfirmDialogState } from './types';

interface ConfirmModalProps {
  dialog: ConfirmDialogState;
  onClose: () => void;
}

export function ConfirmModal({ dialog, onClose }: ConfirmModalProps) {
  return (
    <SharedConfirmModal
      isOpen={dialog.isOpen}
      onClose={onClose}
      onConfirm={dialog.onConfirm}
      title={dialog.title}
      message={dialog.message}
      confirmText={dialog.confirmText || 'Confirmar'}
      cancelText={dialog.cancelText || 'Cancelar'}
      variant={dialog.isDestructive ? 'danger' : 'primary'}
    />
  );
}
