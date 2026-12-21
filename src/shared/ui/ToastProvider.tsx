import type { ReactNode } from 'react';
import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ToastBanner, ToastMotion, type ToastVariantInput } from './Toast';

export type ToastType = ToastVariantInput;

interface ToastMessage {
  id: number;
  text: string;
  type: ToastType;
}

interface ToastContextData {
  show: (text: string, type?: ToastType, durationMs?: number) => void;
  dismiss: () => void;
}

const ToastContext = createContext<ToastContextData | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<ToastMessage | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setMsg(null);
  }, []);

  const show = useCallback((text: string, type: ToastType = 'ok', durationMs = 3800) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setMsg({ id: Date.now(), text, type });
    timerRef.current = setTimeout(() => {
      setMsg(null);
      timerRef.current = null;
    }, durationMs);
  }, []);

  return (
    <ToastContext.Provider value={{ show, dismiss }}>
      {children}
      <AnimatePresence>
        {msg && (
          <ToastMotion
            motionKey={msg.id}
            from="bottom"
            className="fixed bottom-5 right-5 left-5 sm:left-auto z-[9999] max-w-sm sm:max-w-md pointer-events-auto"
          >
            <ToastBanner message={msg.text} variant={msg.type} onDismiss={dismiss} />
          </ToastMotion>
        )}
      </AnimatePresence>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
