import type { ReactNode } from 'react';
import { AlertTriangle, Info, Trash2, ExternalLink } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { cn } from '../utils/cn';

export type ConfirmModalVariant = 'danger' | 'warning' | 'info' | 'primary';

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: ReactNode;
  hint?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  secondaryAction?: {
    label: string;
    onClick: () => void | Promise<void>;
    icon?: ReactNode;
  };
  /** Mantido para compatibilidade e escolha automática do ícone padrão; o estilo visual é único e padronizado. */
  variant?: ConfirmModalVariant;
  isLoading?: boolean;
  icon?: ReactNode;
}

const DEFAULT_ICONS: Record<ConfirmModalVariant, ReactNode> = {
  danger: <Trash2 className="w-5 h-5" />,
  warning: <AlertTriangle className="w-5 h-5" />,
  info: <Info className="w-5 h-5" />,
  primary: <ExternalLink className="w-5 h-5" />,
};

/**
 * Modal de confirmação único e 100% padronizado para TODO o site e painel admin.
 * Mesma superfície, paleta, tipografia, caixa de aviso e botões em linha única.
 */
export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  hint,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  secondaryAction,
  variant = 'danger',
  isLoading = false,
  icon,
}: ConfirmModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      className={cn(secondaryAction ? 'max-w-lg' : 'max-w-md')}
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl border border-[var(--theme-primary,#9d4edd)]/30 bg-[var(--theme-primary,#9d4edd)]/15 text-[var(--theme-secondary,#e0aaff)] flex items-center justify-center shrink-0 mt-0.5">
            {icon ?? DEFAULT_ICONS[variant]}
          </div>

          <div className="text-sm text-white/80 leading-relaxed space-y-3 flex-1 min-w-0">
            <div>{message}</div>
            {hint && (
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white/65 leading-relaxed">
                {hint}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-4 border-t border-white/10">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isLoading}
            className="h-10 px-4 rounded-xl bg-white/[0.06] text-white/80 hover:bg-white/[0.12] hover:text-white border border-white/10 text-sm font-medium whitespace-nowrap justify-center focus:ring-[var(--theme-primary,#9d4edd)]/50 focus:ring-offset-0"
          >
            {cancelText}
          </Button>

          {secondaryAction && (
            <Button
              type="button"
              variant="outline"
              onClick={secondaryAction.onClick}
              disabled={isLoading}
              className="h-10 px-4 rounded-xl border-white/15 bg-white/[0.08] text-white/90 hover:bg-white/[0.15] hover:text-white text-sm font-medium whitespace-nowrap justify-center gap-1.5 focus:ring-[var(--theme-primary,#9d4edd)]/50 focus:ring-offset-0"
            >
              {secondaryAction.icon}
              <span>{secondaryAction.label}</span>
            </Button>
          )}

          <Button
            type="button"
            onClick={onConfirm}
            isLoading={isLoading}
            className="h-10 px-5 rounded-xl text-[var(--theme-bg,#07050f)] bg-[var(--theme-primary,#9d4edd)] hover:brightness-110 shadow-[0_8px_20px_rgba(var(--theme-primary-rgb,157,78,221),0.28)] text-sm font-semibold whitespace-nowrap justify-center focus:ring-[var(--theme-primary,#9d4edd)]/60 focus:ring-offset-0"
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
