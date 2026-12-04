import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { createPortal } from 'react-dom';
import { Trophy, Repeat, Crown, Clock, ArrowLeft, Equal, Grid3X3 } from 'lucide-react';
import { Confetti } from '../word/Confetti';
import { WaitingFor } from '../sync/components/WaitingFor';
import { SymbolIcon } from './SymbolIcon';
import { getModalPortalTarget } from '../../../shared/utils/portal';
import { cn } from '../../../shared/utils/cn';
import type { PlayerSymbol } from './types';

interface UltimateTicTacToeGameOverProps {
  isOpen: boolean;
  isWinner: boolean;
  isDraw: boolean;
  winnerDisplayName: string;
  myPlayerId: string;
  partnerId: string;
  myDisplayName: string;
  partnerDisplayName: string;
  myAvatar?: string;
  partnerAvatar?: string;
  mySymbol: PlayerSymbol | null;
  partnerSymbol: PlayerSymbol | null;
  myMiniWins: number;
  partnerMiniWins: number;
  myRematchReady: boolean;
  partnerRematchReady: boolean;
  dailyScore?: {
    myWins: number;
    partnerWins: number;
    previousMyWins: number;
    previousPartnerWins: number;
    lastWinnerId: string | null;
  };
  onPlayAgain: () => void;
  onBackToLobby?: () => void;
  isSubmitting: boolean;
}

function MiniAvatar({ name, avatar }: { name: string; avatar?: string }) {
  return (
    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-theme-bg/80 border border-theme-card-border overflow-hidden flex items-center justify-center shrink-0">
      {avatar && avatar.includes('.') ? (
        <img src={avatar} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span className="text-sm sm:text-base font-bold text-theme-text">
          {avatar || name.charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

export function UltimateTicTacToeGameOver({
  isOpen,
  isWinner,
  isDraw,
  winnerDisplayName,
  myPlayerId,
  partnerId,
  myDisplayName,
  partnerDisplayName,
  myAvatar,
  partnerAvatar,
  mySymbol,
  partnerSymbol,
  myMiniWins,
  partnerMiniWins,
  myRematchReady,
  partnerRematchReady,
  dailyScore,
  onPlayAgain,
  onBackToLobby,
  isSubmitting,
}: UltimateTicTacToeGameOverProps) {
  const shouldReduceMotion = useReducedMotion();
  const [scoreStepped, setScoreStepped] = useState(false);

  const finalMyWins = dailyScore?.myWins ?? (isWinner ? 1 : 0);
  const finalPartnerWins = dailyScore?.partnerWins ?? (!isWinner && !isDraw ? 1 : 0);
  const prevMyWins =
    dailyScore?.previousMyWins ?? (isWinner ? Math.max(0, finalMyWins - 1) : finalMyWins);
  const prevPartnerWins =
    dailyScore?.previousPartnerWins ??
    (!isWinner && !isDraw ? Math.max(0, finalPartnerWins - 1) : finalPartnerWins);

  useEffect(() => {
    if (!isOpen) {
      setScoreStepped(false);
      return;
    }
    if (shouldReduceMotion || isDraw) {
      setScoreStepped(true);
      return;
    }
    setScoreStepped(false);
    const timer = setTimeout(() => {
      setScoreStepped(true);
    }, 550);
    return () => clearTimeout(timer);
  }, [isOpen, shouldReduceMotion, isDraw]);

  if (!isOpen || typeof document === 'undefined') return null;

  const displayedMyWins = scoreStepped ? finalMyWins : prevMyWins;
  const displayedPartnerWins = scoreStepped ? finalPartnerWins : prevPartnerWins;

  const myWonThisRound = isWinner && !isDraw;
  const partnerWonThisRound = !isWinner && !isDraw;

  const myLeadsAfter = scoreStepped && finalMyWins > finalPartnerWins;
  const partnerLeadsAfter = scoreStepped && finalPartnerWins > finalMyWins;

  let rivalryTag = 'Placar de hoje atualizado';
  if (isDraw) {
    rivalryTag = 'Empate estratégico — hora do desempate!';
  } else if (finalMyWins === finalPartnerWins && finalMyWins > 0) {
    rivalryTag = 'Empate acirrado hoje!';
  } else if (myWonThisRound && finalMyWins > finalPartnerWins && prevMyWins <= prevPartnerWins) {
    rivalryTag = 'Você assumiu a liderança do dia!';
  } else if (partnerWonThisRound && finalPartnerWins > finalMyWins && prevPartnerWins <= prevMyWins) {
    rivalryTag = `${partnerDisplayName} assumiu a liderança do dia!`;
  } else if (myWonThisRound && finalMyWins > finalPartnerWins) {
    rivalryTag = 'Você ampliou sua vantagem hoje!';
  } else if (partnerWonThisRound && finalPartnerWins > finalMyWins) {
    rivalryTag = 'Hora da revanche para empatar hoje!';
  }

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="uttt-game-over-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-6 md:p-8 bg-theme-bg/85 backdrop-blur-xl overflow-y-auto no-scrollbar"
      >
        {isWinner && <Confetti />}

        <motion.div
          initial={shouldReduceMotion ? { opacity: 0 } : { scale: 0.9, y: 22, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { scale: 0.92, y: 16, opacity: 0 }}
          transition={{ type: 'spring', damping: 24, stiffness: 280, delay: 0.04 }}
          className="flex flex-col items-center text-center w-full max-w-sm sm:max-w-md bg-theme-card-bg border border-theme-card-border rounded-3xl p-5 sm:p-7 shadow-2xl z-20 relative overflow-hidden my-auto"
          style={{
            boxShadow: '0 25px 90px rgba(0,0,0,0.85), 0 0 40px rgba(var(--theme-primary-rgb), 0.16)',
          }}
        >
          {/* Faixa superior temática */}
          <div
            className="absolute top-0 inset-x-0 h-1"
            style={{
              background: isWinner
                ? 'linear-gradient(90deg, var(--theme-primary), var(--theme-accent), var(--theme-primary))'
                : 'linear-gradient(90deg, var(--theme-secondary), var(--theme-accent), var(--theme-secondary))',
            }}
          />

          {/* Ambient Glow */}
          <div
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-72 rounded-full pointer-events-none opacity-25"
            style={{
              background: isWinner
                ? 'radial-gradient(circle, var(--theme-primary) 0%, transparent 70%)'
                : 'radial-gradient(circle, var(--theme-secondary) 0%, transparent 70%)',
              filter: 'blur(42px)',
            }}
          />

          {/* Badge + Ícone */}
          <div className="relative flex flex-col items-center mb-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-theme-primary/35 bg-theme-primary/15 text-theme-primary mb-3">
              <Grid3X3 className="w-3 h-3" />
              {isDraw ? 'Empate Geral' : isWinner ? 'Vitória na Partida' : 'Fim de Partida'}
            </div>

            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center border border-theme-card-border bg-theme-bg/70 shadow-xl">
              {isDraw ? (
                <Equal className="w-8 h-8 text-theme-accent" />
              ) : isWinner ? (
                <Trophy className="w-8 h-8 sm:w-9 sm:h-9 text-theme-primary" />
              ) : (
                <SymbolIcon
                  symbol={partnerSymbol ?? 'O'}
                  className="w-8 h-8 sm:w-9 sm:h-9"
                  strokeWidth={10}
                />
              )}
            </div>
          </div>

          {/* Título */}
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-theme-text">
            {isDraw ? 'Empate!' : isWinner ? 'Você Venceu!' : `${winnerDisplayName} Venceu!`}
          </h2>
          <p className="text-xs sm:text-sm text-theme-text-secondary mt-1 mb-4">
            Quadrantes conquistados: {myMiniWins} × {partnerMiniWins}
          </p>

          {/* ── PLACAR DO DIA ANIMADO ── */}
          <div className="w-full rounded-2xl bg-theme-bg/65 border border-theme-card-border p-3.5 sm:p-4 mb-4 relative overflow-hidden">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-widest font-bold text-theme-text-secondary/80 mb-2.5">
              <span className="flex items-center gap-1">
                <Crown className="w-3 h-3 text-theme-primary" />
                Placar do Dia
              </span>
              <span className="flex items-center gap-1 font-medium normal-case tracking-normal text-theme-text-secondary/75">
                <Clock className="w-3 h-3" />
                Zera à meia-noite
              </span>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
              {/* Meu Lado */}
              <motion.div
                animate={
                  scoreStepped && myWonThisRound && !shouldReduceMotion
                    ? { scale: [1, 1.04, 1] }
                    : { scale: 1 }
                }
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className={cn(
                  'relative rounded-xl p-2.5 border transition-colors flex flex-col items-center gap-1.5',
                  myWonThisRound && scoreStepped
                    ? 'bg-theme-primary/15 border-theme-primary/50'
                    : 'bg-theme-card-bg/40 border-theme-card-border'
                )}
              >
                <AnimatePresence>
                  {scoreStepped && myWonThisRound && (
                    <motion.span
                      key="uttt-my-plus-one"
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.6 }}
                      animate={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: [0, 1, 1, 0], y: [8, -10, -18, -24], scale: [0.7, 1.15, 1, 0.9] }
                      }
                      transition={{ duration: 1.15, ease: 'easeOut' }}
                      className="absolute -top-3 right-2 px-2 py-0.5 rounded-full text-xs font-black bg-theme-primary text-theme-bg shadow-lg pointer-events-none"
                    >
                      +1
                    </motion.span>
                  )}
                </AnimatePresence>

                <div className="relative">
                  <MiniAvatar name={myDisplayName} avatar={myAvatar} />
                  {myLeadsAfter && (
                    <motion.div
                      initial={{ scale: 0, rotate: -15 }}
                      animate={{ scale: 1, rotate: 0 }}
                      className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-theme-primary text-theme-bg flex items-center justify-center shadow"
                    >
                      <Crown className="w-3 h-3" fill="currentColor" />
                    </motion.div>
                  )}
                </div>

                <div className="flex items-center gap-1 max-w-full">
                  {mySymbol && <SymbolIcon symbol={mySymbol} className="w-3 h-3 shrink-0" strokeWidth={13} />}
                  <span className="text-xs font-semibold text-theme-text truncate">
                    {myDisplayName}
                  </span>
                </div>

                <div className="relative h-10 sm:h-11 flex items-center justify-center overflow-hidden min-w-[2.5rem]">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={`uttt-my-${displayedMyWins}`}
                      initial={shouldReduceMotion ? { opacity: 0 } : { y: 26, opacity: 0, scale: 1.25 }}
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { y: -26, opacity: 0, scale: 0.8 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                      className={cn(
                        'text-3xl sm:text-4xl font-black tabular-nums leading-none',
                        myWonThisRound && scoreStepped ? 'text-theme-primary' : 'text-theme-text'
                      )}
                    >
                      {displayedMyWins}
                    </motion.span>
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* Divisor */}
              <div className="flex flex-col items-center justify-center px-1">
                <span className="text-sm sm:text-base font-black text-theme-text-secondary/40 select-none">×</span>
              </div>

              {/* Lado do Parceiro */}
              <motion.div
                animate={
                  scoreStepped && partnerWonThisRound && !shouldReduceMotion
                    ? { scale: [1, 1.04, 1] }
                    : { scale: 1 }
                }
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className={cn(
                  'relative rounded-xl p-2.5 border transition-colors flex flex-col items-center gap-1.5',
                  partnerWonThisRound && scoreStepped
                    ? 'bg-theme-secondary/15 border-theme-secondary/50'
                    : 'bg-theme-card-bg/40 border-theme-card-border'
                )}
              >
                <AnimatePresence>
                  {scoreStepped && partnerWonThisRound && (
                    <motion.span
                      key="uttt-partner-plus-one"
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.6 }}
                      animate={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: [0, 1, 1, 0], y: [8, -10, -18, -24], scale: [0.7, 1.15, 1, 0.9] }
                      }
                      transition={{ duration: 1.15, ease: 'easeOut' }}
                      className="absolute -top-3 right-2 px-2 py-0.5 rounded-full text-xs font-black bg-theme-secondary text-theme-bg shadow-lg pointer-events-none"
                    >
                      +1
                    </motion.span>
                  )}
                </AnimatePresence>

                <div className="relative">
                  <MiniAvatar name={partnerDisplayName} avatar={partnerAvatar} />
                  {partnerLeadsAfter && (
                    <motion.div
                      initial={{ scale: 0, rotate: -15 }}
                      animate={{ scale: 1, rotate: 0 }}
                      className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-theme-secondary text-theme-bg flex items-center justify-center shadow"
                    >
                      <Crown className="w-3 h-3" fill="currentColor" />
                    </motion.div>
                  )}
                </div>

                <div className="flex items-center gap-1 max-w-full">
                  {partnerSymbol && (
                    <SymbolIcon symbol={partnerSymbol} className="w-3 h-3 shrink-0" strokeWidth={13} />
                  )}
                  <span className="text-xs font-semibold text-theme-text truncate">
                    {partnerDisplayName}
                  </span>
                </div>

                <div className="relative h-10 sm:h-11 flex items-center justify-center overflow-hidden min-w-[2.5rem]">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={`uttt-partner-${displayedPartnerWins}`}
                      initial={shouldReduceMotion ? { opacity: 0 } : { y: 26, opacity: 0, scale: 1.25 }}
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { y: -26, opacity: 0, scale: 0.8 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                      className={cn(
                        'text-3xl sm:text-4xl font-black tabular-nums leading-none',
                        partnerWonThisRound && scoreStepped ? 'text-theme-secondary' : 'text-theme-text'
                      )}
                    >
                      {displayedPartnerWins}
                    </motion.span>
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: scoreStepped ? 1 : 0.4 }}
              transition={{ duration: 0.3, delay: scoreStepped ? 0.15 : 0 }}
              className="mt-2.5 text-[11px] font-medium text-theme-text-secondary"
            >
              {rivalryTag}
            </motion.div>
          </div>

          {/* Ações */}
          <div className="w-full flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              disabled={myRematchReady || isSubmitting}
              className={cn(
                'w-full flex items-center justify-center gap-2 py-3.5 sm:py-4 px-6 rounded-2xl font-bold text-sm sm:text-base transition-all active:scale-95 shadow-lg relative overflow-hidden group border',
                myRematchReady || isSubmitting
                  ? 'bg-theme-bg/60 border-theme-card-border text-theme-text-secondary cursor-not-allowed'
                  : 'text-theme-text border-theme-primary/40 cursor-pointer'
              )}
              style={
                !myRematchReady && !isSubmitting
                  ? {
                      background:
                        'linear-gradient(135deg, var(--theme-primary) 0%, var(--theme-accent) 100%)',
                    }
                  : undefined
              }
              aria-label="Jogar revanche"
            >
              {!myRematchReady && !isSubmitting && (
                <>
                  <div className="absolute inset-0 bg-theme-bg/25" />
                  <div className="absolute inset-0 bg-white/15 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                </>
              )}
              <span
                className="relative flex items-center gap-2"
                style={
                  !myRematchReady && !isSubmitting
                    ? { textShadow: '0 1px 4px rgba(0,0,0,0.65)' }
                    : undefined
                }
              >
                <Repeat className="w-4 h-4 sm:w-5 sm:h-5" />
                {myRematchReady ? 'Aguardando parceiro...' : 'Jogar revanche'}
              </span>
            </button>

            <WaitingFor
              items={[
                { id: myPlayerId, name: myDisplayName, avatarUrl: myAvatar, done: myRematchReady },
                { id: partnerId, name: partnerDisplayName, avatarUrl: partnerAvatar, done: partnerRematchReady },
              ]}
              label="Prontos:"
            />

            {onBackToLobby && (
              <button
                type="button"
                onClick={onBackToLobby}
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold text-theme-text-secondary hover:text-theme-text hover:bg-theme-bg/40 rounded-xl transition-all cursor-pointer disabled:opacity-40"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar ao Lobby
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    getModalPortalTarget()
  );
}
