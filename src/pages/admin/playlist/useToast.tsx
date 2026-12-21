import { useToast as useGlobalToast } from '../../../shared/ui/ToastProvider';

/**
 * Wrapper de compatibilidade que delega para o ToastProvider global.
 * Mantém o campo `Toast: null` para não quebrar componentes antigos.
 */
export function useToast() {
  const { show } = useGlobalToast();
  return { show, Toast: null };
}
