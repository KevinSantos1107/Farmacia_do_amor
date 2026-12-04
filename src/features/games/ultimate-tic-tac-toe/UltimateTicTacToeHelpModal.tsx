import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, Grid3X3, Target, Sparkles, Trophy } from 'lucide-react';
import { getModalPortalTarget } from '../../../shared/utils/portal';
import { SymbolIcon } from './SymbolIcon';

interface UltimateTicTacToeHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RULES = [
  {
    Icon: Grid3X3,
    title: 'Tabuleiro 3×3 Supremo',
    desc: 'São 9 mini-tabuleiros dentro de um tabuleiro principal. Vença 3 casas em linha dentro de um mini-tabuleiro para conquistá-lo.',
  },
  {
    Icon: Target,
    title: 'Regra da Posição',
    desc: 'A casa onde você joga determina em qual mini-tabuleiro o oponente terá que jogar na rodada seguinte.',
  },
  {
    Icon: Sparkles,
    title: 'Jogada Livre',
    desc: 'Se o mini-tabuleiro de destino já estiver vencido ou empatado, a jogada fica livre em qualquer quadrante ainda aberto.',
  },
  {
    Icon: Trophy,
    title: 'Como Vencer',
    desc: 'Conquiste 3 mini-tabuleiros em linha (horizontal, vertical ou diagonal) no tabuleiro principal. Na revanche, alterna quem começa a partida!',
  },
] as const;

export function UltimateTicTacToeHelpModal({
  isOpen,
  onClose,
}: UltimateTicTacToeHelpModalProps) {
  const shouldReduceMotion = useReducedMotion();

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="uttt-help-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[100001] flex items-center justify-center p-4 bg-theme-bg/85 backdrop-blur-md"
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="uttt-help-title"
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
          transition={{ type: 'spring', damping: 26, stiffness: 320 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-3xl bg-theme-card-bg border border-theme-card-border shadow-2xl p-5 sm:p-6 text-theme-text relative overflow-hidden"
          style={{
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6), 0 0 32px rgba(var(--theme-primary-rgb), 0.14)',
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-theme-bg/70 border border-theme-card-border">
                <SymbolIcon symbol="X" className="w-3.5 h-3.5" strokeWidth={12} />
                <SymbolIcon symbol="O" className="w-3.5 h-3.5" strokeWidth={12} />
              </div>
              <h3 id="uttt-help-title" className="text-lg font-serif font-bold text-theme-text">
                Como Jogar
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar regras"
              className="w-8 h-8 rounded-full flex items-center justify-center text-theme-text-secondary hover:text-theme-text hover:bg-theme-bg/60 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            {RULES.map(({ Icon, title, desc }) => (
              <div
                key={title}
                className="flex items-start gap-3 p-3 rounded-2xl bg-theme-bg/55 border border-theme-card-border/70"
              >
                <div className="w-8 h-8 rounded-xl bg-theme-primary/15 border border-theme-primary/30 flex items-center justify-center text-theme-primary shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-semibold text-theme-text">{title}</h4>
                  <p className="text-xs text-theme-text-secondary leading-relaxed mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-5 w-full py-3 rounded-2xl font-semibold text-sm text-theme-bg transition-transform active:scale-[0.98] cursor-pointer"
            style={{
              background: 'linear-gradient(135deg, var(--theme-primary) 0%, var(--theme-accent) 100%)',
            }}
          >
            Entendi
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    getModalPortalTarget()
  );
}
