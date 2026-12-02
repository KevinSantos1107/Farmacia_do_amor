import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { createPortal } from 'react-dom';
import { Trophy, Repeat, Swords, Crown, Flame, Clock, ArrowLeft } from 'lucide-react';
import { Confetti } from '../word/Confetti';
import { WaitingFor } from '../sync/components/WaitingFor';
import { getModalPortalTarget } from '../../../shared/utils/portal';
import { cn } from '../../../shared/utils/cn';

interface WordDuelGameOverProps {
  isOpen: boolean;
  isWinner: boolean;
  winnerDisplayName: string;
  myPlayerId?: string;
  partnerId?: string;
  myDisplayName?: string;
  partnerDisplayName: string;
  myAvatar?: string;
  partnerAvatar?: string;
  myAttempts: number;
  partnerAttempts: number;
  myRevealedSecret: string | null;
  partnerRevealedSecret: string | null;
  myRematchReady?: boolean;
  partnerRematchReady?: boolean;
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
    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 border border-white/15 overflow-hidden flex items-center justify-center shrink-0">
      {avatar && avatar.includes('.') ? (
        <img src={avatar} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span className="text-sm sm:text-base font-bold text-white/90">
          {avatar || name.charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

function MiniSecretTiles({
  word,
  tone,
}: {
  word: string | null;
  tone: 'emerald' | 'amber' | 'indigo';
}) {
  const letters = (word || '-----').padEnd(5, '-').slice(0, 5).split('');
  const tileStyle =
    tone === 'emerald'
      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.22)]'
      : tone === 'amber'
        ? 'bg-amber-500/20 border-amber-400/50 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.22)]'
        : 'bg-indigo-500/20 border-indigo-400/45 text-indigo-200 shadow-[0_0_12px_rgba(129,140,248,0.2)]';

  return (
    <div className="flex items-center justify-center gap-1 sm:gap-1.5 my-2">
      {letters.map((ch, idx) => (
        <span
          key={idx}
          className={cn(
            'w-7 h-8 sm:w-8 sm:h-9 rounded-lg border flex items-center justify-center font-black text-sm sm:text-base uppercase tracking-wide select-all',
            tileStyle
          )}
        >
          {ch}
        </span>
      ))}
    </div>
  );
}

export function WordDuelGameOver({
  isOpen,
  isWinner,
  winnerDisplayName,
  myPlayerId = 'me',
  partnerId = 'partner',
  myDisplayName = 'Você',
  partnerDisplayName,
  myAvatar,
  partnerAvatar,
  myAttempts,
  partnerAttempts,
  myRevealedSecret,
  partnerRevealedSecret,
  myRematchReady = false,
  partnerRematchReady = false,
  dailyScore,
  onPlayAgain,
  onBackToLobby,
  isSubmitting,
}: WordDuelGameOverProps) {
  const shouldReduceMotion = useReducedMotion();
  const [scoreStepped, setScoreStepped] = useState(false);

  const finalMyWins = dailyScore?.myWins ?? (isWinner ? 1 : 0);
  const finalPartnerWins = dailyScore?.partnerWins ?? (isWinner ? 0 : 1);
  const prevMyWins = dailyScore?.previousMyWins ?? (isWinner ? Math.max(0, finalMyWins - 1) : finalMyWins);
  const prevPartnerWins =
    dailyScore?.previousPartnerWins ?? (!isWinner ? Math.max(0, finalPartnerWins - 1) : finalPartnerWins);

  // Dispara a animação do placar subindo ~550ms após o modal abrir
  useEffect(() => {
    if (!isOpen) {
      setScoreStepped(false);
      return;
    }
    if (shouldReduceMotion) {
      setScoreStepped(true);
      return;
    }
    setScoreStepped(false);
    const timer = setTimeout(() => {
      setScoreStepped(true);
    }, 550);
    return () => clearTimeout(timer);
  }, [isOpen, shouldReduceMotion]);

  if (!isOpen || typeof document === 'undefined') return null;

  const displayedMyWins = scoreStepped ? finalMyWins : prevMyWins;
  const displayedPartnerWins = scoreStepped ? finalPartnerWins : prevPartnerWins;

  const myWonThisRound = isWinner;
  const partnerWonThisRound = !isWinner;

  const myLeadsAfter = scoreStepped && finalMyWins > finalPartnerWins;
  const partnerLeadsAfter = scoreStepped && finalPartnerWins > finalMyWins;

  let rivalryTag = 'Placar de hoje atualizado';
  if (finalMyWins === finalPartnerWins && finalMyWins > 0) {
    rivalryTag = 'Empate acirrado hoje!';
  } else if (myWonThisRound && finalMyWins > finalPartnerWins && prevMyWins <= prevPartnerWins) {
    rivalryTag = 'Você assumiu a liderança do dia!';
  } else if (partnerWonThisRound && finalPartnerWins > finalMyWins && prevPartnerWins <= prevMyWins) {
    rivalryTag = `${partnerDisplayName} assumiu a liderança do dia!`;
  } else if (myWonThisRound && finalMyWins > finalPartnerWins) {
    rivalryTag = 'Você ampliou sua vantagem hoje!';
  } else if (!myWonThisRound && finalPartnerWins > finalMyWins) {
    rivalryTag = 'Hora da revanche para empatar hoje!';
  }

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="word-duel-game-over-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-6 md:p-8 bg-black/85 backdrop-blur-xl overflow-y-auto no-scrollbar"
      >
        {isWinner && <Confetti />}

        <motion.div
          initial={shouldReduceMotion ? { opacity: 0 } : { scale: 0.9, y: 22, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { scale: 0.92, y: 16, opacity: 0 }}
          transition={{ type: 'spring', damping: 24, stiffness: 280, delay: 0.04 }}
          className="flex flex-col items-center text-center w-full max-w-sm sm:max-w-md bg-gradient-to-b from-[#171226]/98 via-[#110d1b]/98 to-[#0b0912]/98 border border-white/15 rounded-3xl p-5 sm:p-7 shadow-[0_25px_90px_rgba(0,0,0,0.9)] z-20 relative overflow-hidden my-auto"
        >
          {/* Faixa superior brilhante */}
          <div
            className={cn(
              'absolute top-0 inset-x-0 h-1',
              isWinner
                ? 'bg-gradient-to-r from-amber-400 via-emerald-400 to-amber-400'
                : 'bg-gradient-to-r from-indigo-500 via-rose-500 to-indigo-500'
            )}
          />

          {/* Ambient Glow */}
          <div
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-72 rounded-full pointer-events-none opacity-30"
            style={{
              background: isWinner
                ? 'radial-gradient(circle, #fbbf24 0%, rgba(52,211,153,0.4) 45%, transparent 70%)'
                : 'radial-gradient(circle, #818cf8 0%, rgba(244,63,94,0.35) 45%, transparent 70%)',
              filter: 'blur(42px)',
            }}
          />

          {/* Badge competitiva + Troféu */}
          <div className="relative flex flex-col items-center mb-3">
            <div
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border mb-3',
                isWinner
                  ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                  : 'bg-indigo-500/15 border-indigo-400/35 text-indigo-300'
              )}
            >
              <Flame className="w-3 h-3" />
              {isWinner ? 'Vitória na Rodada' : 'Fim de Rodada'}
            </div>

            <div
              className={cn(
                'w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center border shadow-xl',
                isWinner
                  ? 'bg-gradient-to-br from-amber-500/25 to-emerald-500/15 border-amber-400/40 shadow-amber-500/20'
                  : 'bg-gradient-to-br from-indigo-500/20 to-rose-500/15 border-indigo-400/30 shadow-indigo-500/15'
              )}
            >
              {isWinner ? (
                <Trophy className="w-8 h-8 sm:w-9 sm:h-9 text-amber-400" />
              ) : (
                <Swords className="w-7 h-7 sm:w-8 sm:h-8 text-indigo-300" />
              )}
            </div>
          </div>

          {/* Título */}
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {isWinner ? 'Você Venceu!' : `${winnerDisplayName} Venceu!`}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1 mb-4">
            {isWinner
              ? `Você decifrou em ${myAttempts} ${myAttempts === 1 ? 'tentativa' : 'tentativas'}!`
              : `${winnerDisplayName} decifrou sua palavra em ${partnerAttempts} ${partnerAttempts === 1 ? 'tentativa' : 'tentativas'}.`}
          </p>

          {/* ── PLACAR DO DIA ANIMADO ─────────────────────────────────────────────── */}
          <div className="w-full rounded-2xl bg-black/45 border border-white/12 p-3.5 sm:p-4 mb-4 relative overflow-hidden">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-widest font-bold text-white/45 mb-2.5">
              <span className="flex items-center gap-1">
                <Crown className="w-3 h-3 text-amber-400/80" />
                Placar do Dia
              </span>
              <span className="flex items-center gap-1 font-medium normal-case tracking-normal text-white/40">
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
                    ? 'bg-amber-500/15 border-amber-400/45 shadow-[0_0_24px_rgba(251,191,36,0.2)]'
                    : 'bg-white/[0.03] border-white/10'
                )}
              >
                {/* Badge flutuante +1 */}
                <AnimatePresence>
                  {scoreStepped && myWonThisRound && (
                    <motion.span
                      key="my-plus-one"
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.6 }}
                      animate={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: [0, 1, 1, 0], y: [8, -10, -18, -24], scale: [0.7, 1.15, 1, 0.9] }
                      }
                      transition={{ duration: 1.15, ease: 'easeOut' }}
                      className="absolute -top-3 right-2 px-2 py-0.5 rounded-full text-xs font-black bg-emerald-400 text-neutral-950 shadow-lg pointer-events-none"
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
                      className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-amber-400 text-neutral-950 flex items-center justify-center shadow"
                    >
                      <Crown className="w-3 h-3" fill="currentColor" />
                    </motion.div>
                  )}
                </div>

                <span className="text-xs font-semibold text-white/85 truncate max-w-full">
                  {myDisplayName}
                </span>

                <div className="relative h-10 sm:h-11 flex items-center justify-center overflow-hidden min-w-[2.5rem]">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={`my-${displayedMyWins}`}
                      initial={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { y: 26, opacity: 0, scale: 1.25 }
                      }
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      exit={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { y: -26, opacity: 0, scale: 0.8 }
                      }
                      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                      className={cn(
                        'text-3xl sm:text-4xl font-black tabular-nums leading-none',
                        myWonThisRound && scoreStepped ? 'text-amber-300' : 'text-white'
                      )}
                    >
                      {displayedMyWins}
                    </motion.span>
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* Divisor VS */}
              <div className="flex flex-col items-center justify-center px-1">
                <span className="text-sm sm:text-base font-black text-white/25 select-none">×</span>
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
                    ? 'bg-indigo-500/18 border-indigo-400/50 shadow-[0_0_24px_rgba(129,140,248,0.22)]'
                    : 'bg-white/[0.03] border-white/10'
                )}
              >
                <AnimatePresence>
                  {scoreStepped && partnerWonThisRound && (
                    <motion.span
                      key="partner-plus-one"
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.6 }}
                      animate={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { opacity: [0, 1, 1, 0], y: [8, -10, -18, -24], scale: [0.7, 1.15, 1, 0.9] }
                      }
                      transition={{ duration: 1.15, ease: 'easeOut' }}
                      className="absolute -top-3 right-2 px-2 py-0.5 rounded-full text-xs font-black bg-indigo-400 text-neutral-950 shadow-lg pointer-events-none"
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
                      className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-amber-400 text-neutral-950 flex items-center justify-center shadow"
                    >
                      <Crown className="w-3 h-3" fill="currentColor" />
                    </motion.div>
                  )}
                </div>

                <span className="text-xs font-semibold text-white/85 truncate max-w-full">
                  {partnerDisplayName}
                </span>

                <div className="relative h-10 sm:h-11 flex items-center justify-center overflow-hidden min-w-[2.5rem]">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={`partner-${displayedPartnerWins}`}
                      initial={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { y: 26, opacity: 0, scale: 1.25 }
                      }
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      exit={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { y: -26, opacity: 0, scale: 0.8 }
                      }
                      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                      className={cn(
                        'text-3xl sm:text-4xl font-black tabular-nums leading-none',
                        partnerWonThisRound && scoreStepped ? 'text-indigo-300' : 'text-white'
                      )}
                    >
                      {displayedPartnerWins}
                    </motion.span>
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>

            {/* Status competitivo após a subida do número */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: scoreStepped ? 1 : 0.4 }}
              transition={{ duration: 0.3, delay: scoreStepped ? 0.15 : 0 }}
              className="mt-2.5 text-[11px] font-medium text-white/65"
            >
              {rivalryTag}
            </motion.div>
          </div>

          {/* ── PALAVRAS REVELADAS ──────────────────────────────────────────────── */}
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
            <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-3 flex flex-col items-center">
              <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold">
                Sua Palavra
              </span>
              <MiniSecretTiles word={myRevealedSecret} tone="emerald" />
              <span className="text-[11px] text-neutral-400">
                {partnerAttempts} {partnerAttempts === 1 ? 'tentativa' : 'tentativas'} de {partnerDisplayName}
              </span>
            </div>

            <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-3 flex flex-col items-center">
              <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold">
                Palavra de {partnerDisplayName}
              </span>
              <MiniSecretTiles word={partnerRevealedSecret} tone={isWinner ? 'amber' : 'indigo'} />
              <span className="text-[11px] text-neutral-400">
                {myAttempts} {myAttempts === 1 ? 'tentativa sua' : 'tentativas suas'}
              </span>
            </div>
          </div>

          {/* ── AÇÕES (mesmo estilo e mecânica de confirmação do Sincronia) ──────── */}
          <div className="w-full flex flex-col items-center gap-3.5">
            <button
              onClick={onPlayAgain}
              disabled={myRematchReady || isSubmitting}
              className={cn(
                'w-full flex items-center justify-center gap-2 py-4 px-6 rounded-2xl font-bold text-base transition-all active:scale-95 shadow-lg relative overflow-hidden group',
                myRematchReady || isSubmitting
                  ? 'bg-white/10 text-white/50 cursor-not-allowed'
                  : 'text-white cursor-pointer'
              )}
              style={
                !myRematchReady && !isSubmitting
                  ? {
                      background:
                        'linear-gradient(135deg, var(--theme-primary) 0%, var(--theme-accent, var(--theme-primary)) 100%)',
                    }
                  : {}
              }
              aria-label="Jogar revanche"
            >
              {!myRematchReady && !isSubmitting && (
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              )}
              <span className="relative flex items-center gap-2">
                <Repeat className="w-5 h-5" />
                Jogar revanche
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
                onClick={onBackToLobby}
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold text-white/55 hover:text-white/90 hover:bg-white/5 rounded-xl transition-all cursor-pointer disabled:opacity-40"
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
