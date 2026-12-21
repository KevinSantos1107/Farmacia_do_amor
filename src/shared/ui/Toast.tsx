import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, Heart, Sparkles, X } from 'lucide-react';
import { cn } from '../utils/cn';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info' | 'love' | 'celebration';

export type ToastVariantInput =
  | ToastVariant
  | 'ok'
  | 'err'
  | 'warn';

export function normalizeToastVariant(type?: ToastVariantInput): ToastVariant {
  switch (type) {
    case 'ok':
    case 'success':
      return 'success';
    case 'err':
    case 'error':
      return 'error';
    case 'warn':
    case 'warning':
      return 'warning';
    case 'love':
      return 'love';
    case 'celebration':
      return 'celebration';
    case 'info':
    default:
      return 'info';
  }
}

interface VariantStyle {
  border: string;
  glow: string;
  iconWrap: string;
  accentText: string;
  defaultIcon: ReactNode;
}

const VARIANT_STYLES: Record<ToastVariant, VariantStyle> = {
  success: {
    border: 'border-emerald-400/40',
    glow: 'shadow-[0_14px_42px_rgba(0,0,0,0.62),0_0_24px_rgba(16,185,129,0.16)]',
    iconWrap: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300',
    accentText: 'text-emerald-200',
    defaultIcon: <CheckCircle2 className="w-4 h-4" />,
  },
  error: {
    border: 'border-rose-400/40',
    glow: 'shadow-[0_14px_42px_rgba(0,0,0,0.62),0_0_24px_rgba(244,63,94,0.18)]',
    iconWrap: 'bg-rose-500/15 border-rose-400/35 text-rose-300',
    accentText: 'text-rose-200',
    defaultIcon: <AlertCircle className="w-4 h-4" />,
  },
  warning: {
    border: 'border-amber-400/40',
    glow: 'shadow-[0_14px_42px_rgba(0,0,0,0.62),0_0_24px_rgba(245,158,11,0.16)]',
    iconWrap: 'bg-amber-500/15 border-amber-400/35 text-amber-300',
    accentText: 'text-amber-200',
    defaultIcon: <AlertTriangle className="w-4 h-4" />,
  },
  info: {
    border: 'border-[var(--theme-primary,#9d4edd)]/40',
    glow: 'shadow-[0_14px_42px_rgba(0,0,0,0.62),0_0_24px_rgba(var(--theme-primary-rgb,157,78,221),0.18)]',
    iconWrap: 'bg-[var(--theme-primary,#9d4edd)]/15 border-[var(--theme-primary,#9d4edd)]/35 text-[var(--theme-secondary,#e0aaff)]',
    accentText: 'text-white',
    defaultIcon: <Info className="w-4 h-4" />,
  },
  love: {
    border: 'border-pink-400/40',
    glow: 'shadow-[0_14px_42px_rgba(0,0,0,0.62),0_0_24px_rgba(236,72,153,0.2)]',
    iconWrap: 'bg-pink-500/15 border-pink-400/35 text-pink-300',
    accentText: 'text-pink-100',
    defaultIcon: <Heart className="w-4 h-4 fill-pink-400/60" />,
  },
  celebration: {
    border: 'border-pink-400/45',
    glow: 'shadow-[0_14px_42px_rgba(0,0,0,0.65),0_0_30px_rgba(236,72,153,0.24)]',
    iconWrap: 'bg-gradient-to-br from-pink-500/25 to-purple-500/25 border-pink-400/40 text-pink-200',
    accentText: 'text-pink-100',
    defaultIcon: <Sparkles className="w-4 h-4" />,
  },
};

/**
 * Superfície padrão de TODOS os toasts da aplicação.
 * Garante o mesmo fundo, blur, raio, borda, sombra e tipografia no site e no admin.
 */
export const TOAST_SURFACE_BASE =
  'bg-[#0f0c1d]/92 backdrop-blur-xl border rounded-2xl text-white';

export const TOAST_SPRING = {
  type: 'spring' as const,
  damping: 26,
  stiffness: 340,
};

export interface ToastBannerProps {
  message: ReactNode;
  variant?: ToastVariantInput;
  icon?: ReactNode;
  onDismiss?: () => void;
  compact?: boolean;
  className?: string;
}

/**
 * Toast padrão de notificação (status, sucesso, erro, aviso, saudação, feedback de jogo).
 */
export function ToastBanner({
  message,
  variant = 'info',
  icon,
  onDismiss,
  compact = false,
  className,
}: ToastBannerProps) {
  const normalized = normalizeToastVariant(variant);
  const style = VARIANT_STYLES[normalized];

  return (
    <div
      role={normalized === 'error' ? 'alert' : 'status'}
      aria-live={normalized === 'error' ? 'assertive' : 'polite'}
      className={cn(
        TOAST_SURFACE_BASE,
        style.border,
        style.glow,
        'flex items-center gap-3',
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3',
        className
      )}
    >
      <div
        className={cn(
          'border flex items-center justify-center shrink-0',
          style.iconWrap,
          compact ? 'w-7 h-7 rounded-lg' : 'w-8 h-8 rounded-xl'
        )}
      >
        {icon ?? style.defaultIcon}
      </div>

      <span
        className={cn(
          'flex-1 font-medium leading-snug',
          style.accentText,
          compact ? 'text-xs' : 'text-sm'
        )}
      >
        {message}
      </span>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar notificação"
          className="p-1.5 rounded-lg text-white/45 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export interface ToastAction {
  label: string;
  onClick: () => void;
  icon?: ReactNode;
  variant?: 'primary' | 'neutral' | 'danger';
}

export interface ActionToastCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  secondaryAction: ToastAction;
  primaryAction: ToastAction;
  className?: string;
}

/**
 * Card padrão para TODOS os toasts interativos (convites e retorno para partidas).
 */
export function ActionToastCard({
  icon,
  title,
  description,
  secondaryAction,
  primaryAction,
  className,
}: ActionToastCardProps) {
  const style = VARIANT_STYLES.info;

  const secondaryClass =
    secondaryAction.variant === 'danger'
      ? 'text-rose-300 bg-rose-500/12 hover:bg-rose-500/22 border border-rose-400/25'
      : 'text-white/80 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10';

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        TOAST_SURFACE_BASE,
        style.border,
        style.glow,
        'flex flex-col gap-3 p-4 w-[min(92vw,340px)]',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'w-9 h-9 rounded-xl border flex items-center justify-center shrink-0',
            style.iconWrap
          )}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-semibold text-white leading-tight truncate">{title}</h4>
          <p className="text-xs text-white/65 mt-0.5 leading-snug">{description}</p>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={secondaryAction.onClick}
          className={cn(
            'flex-1 h-9 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer',
            secondaryClass
          )}
        >
          {secondaryAction.icon}
          <span>{secondaryAction.label}</span>
        </button>

        <button
          type="button"
          onClick={primaryAction.onClick}
          className="flex-1 h-9 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 text-[var(--theme-bg,#07050f)] bg-[var(--theme-primary,#9d4edd)] hover:brightness-110 shadow-lg transition-all cursor-pointer"
        >
          {primaryAction.icon}
          <span>{primaryAction.label}</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Wrapper animado padrão para entrada/saída de toasts vindos do topo ou base.
 */
export function ToastMotion({
  motionKey,
  from = 'bottom',
  className,
  style,
  children,
}: {
  motionKey: string | number;
  from?: 'top' | 'bottom';
  className?: string;
  style?: React.CSSProperties;
  children: ReactNode;
}) {
  const offset = from === 'top' ? -24 : 24;
  return (
    <motion.div
      key={motionKey}
      initial={{ opacity: 0, y: offset, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: from === 'top' ? -16 : 16, scale: 0.96 }}
      transition={TOAST_SPRING}
      style={style}
      className={className}
    >
      {children}
    </motion.div>
  );
}
