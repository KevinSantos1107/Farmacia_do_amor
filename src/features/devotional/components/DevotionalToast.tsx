/**
 * DevotionalToast.tsx
 *
 * Toast padronizado para notificações do Devocional.
 */

import { AnimatePresence } from 'framer-motion';
import { ToastBanner, ToastMotion } from '../../../shared/ui/Toast';

export interface ToastMessage {
  id: string;
  type?: 'success' | 'love' | 'info' | 'error';
  text: string;
}

interface DevotionalToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function DevotionalToast({ toast, onDismiss }: DevotionalToastProps) {
  return (
    <AnimatePresence>
      {toast && (
        <ToastMotion
          motionKey={toast.id}
          from="bottom"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100000] max-w-sm w-[min(92vw,384px)] pointer-events-auto"
        >
          <ToastBanner
            message={toast.text}
            variant={toast.type || 'info'}
            onDismiss={onDismiss}
          />
        </ToastMotion>
      )}
    </AnimatePresence>
  );
}
