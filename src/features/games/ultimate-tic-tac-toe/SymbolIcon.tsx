import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '../../../shared/utils/cn';
import type { PlayerSymbol } from './types';

interface SymbolIconProps {
  symbol: PlayerSymbol;
  className?: string;
  animated?: boolean;
  strokeWidth?: number;
  dimmed?: boolean;
}

/**
 * Renderiza X ou O com diferenciação clara por forma geométrica E cor derivada
 * exclusivamente das variáveis de tema (--theme-primary para X, --theme-secondary para O).
 */
export function SymbolIcon({
  symbol,
  className,
  animated = false,
  strokeWidth = 10,
  dimmed = false,
}: SymbolIconProps) {
  const shouldReduceMotion = useReducedMotion();
  const colorVar = symbol === 'X' ? 'var(--theme-primary)' : 'var(--theme-secondary)';
  const rgbVar = symbol === 'X' ? 'var(--theme-primary-rgb)' : 'var(--theme-secondary-rgb)';

  if (symbol === 'X') {
    return (
      <svg
        viewBox="0 0 80 80"
        className={cn('select-none', className)}
        style={{
          color: colorVar,
          filter: dimmed ? undefined : `drop-shadow(0 0 8px rgba(${rgbVar}, 0.45))`,
        }}
        aria-hidden="true"
      >
        <motion.line
          x1="20"
          y1="20"
          x2="60"
          y2="60"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          initial={animated && !shouldReduceMotion ? { pathLength: 0, opacity: 0 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        />
        <motion.line
          x1="60"
          y1="20"
          x2="20"
          y2="60"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          initial={animated && !shouldReduceMotion ? { pathLength: 0, opacity: 0 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.18, delay: animated && !shouldReduceMotion ? 0.06 : 0, ease: 'easeOut' }}
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 80 80"
      className={cn('select-none', className)}
      style={{
        color: colorVar,
        filter: dimmed ? undefined : `drop-shadow(0 0 8px rgba(${rgbVar}, 0.45))`,
      }}
      aria-hidden="true"
    >
      <motion.circle
        cx="40"
        cy="40"
        r="21"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        initial={animated && !shouldReduceMotion ? { pathLength: 0, opacity: 0 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
      />
      {/* Anel interno sutil para reforçar a diferenciação visual além da cor */}
      <circle
        cx="40"
        cy="40"
        r="12"
        fill="none"
        stroke="currentColor"
        strokeWidth={Math.max(1.5, strokeWidth * 0.22)}
        strokeOpacity={0.35}
      />
    </svg>
  );
}
