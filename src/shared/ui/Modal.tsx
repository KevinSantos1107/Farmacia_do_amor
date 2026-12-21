import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../utils/cn';
import { X } from 'lucide-react';
import { lockBodyScroll } from '../utils/scrollLock';
import { getModalPortalTarget } from '../utils/portal';
import { useOverlayHistory } from '../hooks/useOverlayHistory';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export const Modal = ({ isOpen, onClose, title, children, className }: ModalProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(isOpen, dialogRef);

  const { handleDismiss } = useOverlayHistory({
    id: `modal-${(title || 'dialog').toLowerCase().replace(/\s+/g, '-')}`,
    isOpen,
    onClose,
  });

  // Ref para estabilizar handleDismiss no listener de teclado sem re-registrar a cada render
  const handleDismissRef = useRef(handleDismiss);
  handleDismissRef.current = handleDismiss;

  useEffect(() => {
    if (isOpen) {
      const unlock = lockBodyScroll();
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') handleDismissRef.current();
      };
      window.addEventListener('keydown', onKey);
      return () => {
        unlock();
        window.removeEventListener('keydown', onKey);
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100001] flex items-center justify-center p-4 overscroll-contain">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={handleDismiss}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
        className={cn(
          'relative z-10 w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#0f0c1d]/95 backdrop-blur-xl p-5 shadow-[0_20px_60px_rgba(0,0,0,0.75)] border border-white/10 ring-1 ring-white/5 focus:outline-none animate-in fade-in zoom-in-95 duration-200 overscroll-contain',
          className
        )}
      >
        <div className="flex items-start justify-between mb-4 gap-3">
          {title && <h2 id="modal-title" className="text-base font-semibold text-white leading-snug">{title}</h2>}
          <button
            type="button"
            onClick={handleDismiss}
            className="shrink-0 rounded-lg p-1.5 text-white/45 hover:text-white hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-primary,#9d4edd)]/60 transition-colors cursor-pointer"
            aria-label="Fechar"
            title="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="text-white">{children}</div>
      </div>
    </div>,
    getModalPortalTarget()
  );
};
