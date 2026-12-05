import { memo, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Sparkles, Target, Equal, LogOut } from 'lucide-react';
import { cn } from '../../../shared/utils/cn';
import {
  CELLS_PER_MINI_BOARD,
  QUADRANT_LABELS,
  getMiniBoardWinningLine,
} from './gameLogic';
import { SymbolIcon } from './SymbolIcon';
import { UltimateDailyScorePill } from './UltimateDailyScorePill';
import type { PlayerSymbol, UltimateTTTBoardState } from './types';

interface UltimateTicTacToeBoardProps {
  boardState: UltimateTTTBoardState;
  mySymbol: PlayerSymbol | null;
  myDisplayName: string;
  partnerDisplayName: string;
  myAvatar?: string;
  partnerAvatar?: string;
  xPlayerId: string | null;
  oPlayerId: string | null;
  myPlayerId: string;
  isMyTurn: boolean;
  isPartnerOffline?: boolean;
  isSubmitting: boolean;
  errorMsg: string | null;
  dailyScore: {
    myWins: number;
    partnerWins: number;
  };
  onCellClick: (board: number, cell: number) => void;
  onProposeEndGame?: () => void;
}

export function UltimateTicTacToeBoard({
  boardState,
  mySymbol,
  myDisplayName,
  partnerDisplayName,
  myAvatar,
  partnerAvatar,
  isMyTurn,
  isPartnerOffline = false,
  isSubmitting,
  errorMsg,
  dailyScore,
  onCellClick,
  onProposeEndGame,
}: UltimateTicTacToeBoardProps) {
  const shouldReduceMotion = useReducedMotion();
  const {
    cells,
    miniBoards,
    activeBoard,
    currentTurn,
    winner,
    winningLine,
    lastMove,
    status,
    moveCount,
  } = boardState;

  const isFinished = status === 'finished';
  const isFreePlay = !isFinished && activeBoard === -1;

  const xWonCount = useMemo(
    () => miniBoards.filter((m) => m === 'X').length,
    [miniBoards]
  );
  const oWonCount = useMemo(
    () => miniBoards.filter((m) => m === 'O').length,
    [miniBoards]
  );

  const xPlayerName = mySymbol === 'X' ? myDisplayName : partnerDisplayName;
  const oPlayerName = mySymbol === 'O' ? myDisplayName : partnerDisplayName;
  const xPlayerAvatar = mySymbol === 'X' ? myAvatar : partnerAvatar;
  const oPlayerAvatar = mySymbol === 'O' ? myAvatar : partnerAvatar;

  const turnColorRgb =
    currentTurn === 'X' ? 'var(--theme-primary-rgb)' : 'var(--theme-secondary-rgb)';
  const turnColorVar =
    currentTurn === 'X' ? 'var(--theme-primary)' : 'var(--theme-secondary)';

  const statusText = useMemo(() => {
    if (isFinished) {
      if (winner === 'draw') return 'Empate!';
      return winner === mySymbol ? 'Você venceu!' : `${partnerDisplayName} venceu!`;
    }
    return isMyTurn ? 'Sua vez!' : `Vez de ${partnerDisplayName}...`;
  }, [isFinished, winner, mySymbol, partnerDisplayName, isMyTurn]);

  return (
    <div className="w-full h-full flex flex-col lg:grid lg:grid-cols-[minmax(260px,300px)_minmax(0,1fr)] lg:items-center gap-2 sm:gap-3.5 lg:gap-8 max-w-5xl mx-auto min-h-0 overflow-x-hidden">
      {/* ── HUD LATERAL (DESKTOP) / CABEÇALHO ADAPTATIVO (MOBILE & TABLET) ── */}
      <div className="w-full flex flex-col gap-2 sm:gap-2.5 lg:gap-4 shrink-0">
        {/* Linha do Placar + Botão Sair no Mobile/Desktop */}
        <div className="relative flex items-center justify-center lg:justify-between w-full min-h-[30px]">
          <UltimateDailyScorePill
            myName={myDisplayName}
            partnerName={partnerDisplayName}
            myWins={dailyScore.myWins}
            partnerWins={dailyScore.partnerWins}
          />
          {onProposeEndGame && (
            <button
              type="button"
              onClick={onProposeEndGame}
              className="absolute right-0 lg:static p-1.5 sm:p-2 rounded-full text-theme-text-secondary/60 hover:text-theme-text hover:bg-theme-card-bg/80 border border-transparent hover:border-theme-card-border transition-colors cursor-pointer"
              title="Encerrar partida"
              aria-label="Encerrar partida"
            >
              <LogOut className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            </button>
          )}
        </div>

        {/* Cartões dos Jogadores X e O: 2 colunas no mobile/tablet, empilhados no desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 sm:gap-3">
          <PlayerTurnCard
            name={xPlayerName}
            avatar={xPlayerAvatar}
            symbol="X"
            isMe={mySymbol === 'X'}
            isActive={!isFinished && currentTurn === 'X'}
            isOffline={!isFinished && mySymbol !== 'X' && isPartnerOffline}
            miniWins={xWonCount}
          />
          <PlayerTurnCard
            name={oPlayerName}
            avatar={oPlayerAvatar}
            symbol="O"
            isMe={mySymbol === 'O'}
            isActive={!isFinished && currentTurn === 'O'}
            isOffline={!isFinished && mySymbol !== 'O' && isPartnerOffline}
            miniWins={oWonCount}
          />
        </div>

        {/* Barra de status do turno */}
        <motion.div
          key={`${currentTurn}-${status}`}
          initial={shouldReduceMotion ? false : { opacity: 0.75, y: -2 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="flex items-center justify-between gap-2 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-2xl border backdrop-blur-md text-xs sm:text-sm font-medium"
          style={{
            borderColor: isFinished
              ? 'var(--theme-card-border)'
              : isMyTurn
                ? `rgba(${turnColorRgb}, 0.55)`
                : 'var(--theme-card-border)',
            backgroundColor: isFinished
              ? 'rgba(var(--theme-primary-rgb), 0.06)'
              : isMyTurn
                ? `rgba(${turnColorRgb}, 0.12)`
                : 'var(--theme-card-bg)',
            boxShadow:
              !isFinished && isMyTurn
                ? `0 0 18px rgba(${turnColorRgb}, 0.16)`
                : undefined,
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {isFreePlay ? (
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" style={{ color: turnColorVar }} />
            ) : (
              <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" style={{ color: turnColorVar }} />
            )}
            <span className="truncate text-theme-text leading-snug">
              {statusText}
            </span>
          </div>
          <span className="text-[10px] sm:text-xs text-theme-text-secondary tabular-nums shrink-0">
            #{moveCount}
          </span>
        </motion.div>

        {/* Mini mapa do quadrante (visível em desktop para referência rápida) */}
        <div className="hidden lg:flex items-center justify-between p-3.5 rounded-2xl bg-theme-card-bg/60 border border-theme-card-border">
          <div className="space-y-0.5 min-w-0 pr-3">
            <span className="block text-[10px] uppercase tracking-widest text-theme-text-secondary font-semibold">
              Tabuleiro
            </span>
            <span className="block text-xs font-medium text-theme-text">
              {moveCount} {moveCount === 1 ? 'jogada' : 'jogadas'}
            </span>
          </div>
          <div
            className="grid grid-cols-3 gap-1 p-1.5 rounded-xl bg-theme-bg/80 border transition-all duration-300 shrink-0"
            style={{
              borderColor: isFreePlay ? `rgba(${turnColorRgb}, 0.7)` : 'var(--theme-card-border)',
              boxShadow: isFreePlay ? `0 0 12px rgba(${turnColorRgb}, 0.25)` : undefined,
            }}
            aria-hidden="true"
          >
            {miniBoards.map((m, idx) => {
              const isTarget = !isFinished && activeBoard === idx;
              return (
                <div
                  key={idx}
                  className={cn(
                    'w-3.5 h-3.5 rounded-[3px] flex items-center justify-center text-[8px] font-bold transition-all',
                    m === 'X'
                      ? 'bg-theme-primary/30 text-theme-primary'
                      : m === 'O'
                        ? 'bg-theme-secondary/30 text-theme-secondary'
                        : m === 'draw'
                          ? 'bg-theme-card-border text-theme-text-secondary'
                          : isTarget
                            ? 'border'
                            : 'bg-theme-card-bg'
                  )}
                  style={
                    isTarget
                      ? {
                          backgroundColor: `rgba(${turnColorRgb}, 0.25)`,
                          borderColor: turnColorVar,
                        }
                      : undefined
                  }
                >
                  {m === 'X' || m === 'O' ? m : m === 'draw' ? '—' : ''}
                </div>
              );
            })}
          </div>
        </div>

        {/* Erro sutil caso ocorra conflito */}
        <AnimatePresence>
          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="px-3 py-1.5 rounded-xl bg-theme-card-bg border border-theme-secondary/50 text-theme-secondary text-xs text-center"
            >
              {errorMsg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── TABULEIRO PRINCIPAL 3×3 (81 CÉLULAS) ── */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center py-0.5">
        {/*
          Regra de destaque dinâmico:
          - Quando for jogada livre (activeBoard === -1): envolve TODO o tabuleiro principal
            homogeneamente com borda/brilho sutil na cor do jogador da vez (nunca os 9 individuais).
          - Quando exigir mini-tabuleiro específico: o contorno externo fica neutro e apenas
            o mini-tabuleiro obrigatório recebe a borda/brilho sutil.
        */}
        <div
          className={cn(
            'relative aspect-square w-[min(94vw,57dvh)] sm:w-[min(82vw,60dvh)] md:w-[min(76vw,62dvh)] lg:w-[min(56vw,74dvh)] xl:w-[min(52vw,76dvh)] max-w-[600px] p-2 sm:p-3 md:p-3.5 rounded-2xl sm:rounded-3xl bg-theme-card-bg/65 backdrop-blur-xl transition-all duration-300 border-2'
          )}
          style={{
            borderColor: isFreePlay
              ? `rgba(${turnColorRgb}, 0.8)`
              : 'var(--theme-card-border)',
            boxShadow: isFreePlay
              ? `0 0 28px rgba(${turnColorRgb}, 0.28), inset 0 0 18px rgba(${turnColorRgb}, 0.08)`
              : '0 20px 50px rgba(0, 0, 0, 0.45)',
          }}
        >
          <div
            className="grid grid-cols-3 grid-rows-3 gap-1.5 sm:gap-2.5 md:gap-3 w-full h-full"
            role="grid"
            aria-label="Tabuleiro principal do Jogo da Velha Supreme"
          >
            {miniBoards.map((miniStatus, boardIdx) => {
              const isWinningMini = winningLine?.includes(boardIdx) ?? false;
              const isTargeted = !isFinished && activeBoard === boardIdx;
              const isPlayableBoard =
                !isFinished &&
                isMyTurn &&
                !isSubmitting &&
                miniStatus === '' &&
                (activeBoard === -1 || activeBoard === boardIdx);

              // Quando um mini-tabuleiro específico está ativo, os demais abertos ficam esmaecidos
              const isDimmedByRestriction =
                !isFinished &&
                activeBoard !== -1 &&
                activeBoard !== boardIdx &&
                miniStatus === '';

              return (
                <MiniBoard
                  key={boardIdx}
                  boardIdx={boardIdx}
                  cells={cells.slice(
                    boardIdx * CELLS_PER_MINI_BOARD,
                    (boardIdx + 1) * CELLS_PER_MINI_BOARD
                  )}
                  miniStatus={miniStatus}
                  mySymbol={mySymbol}
                  isTargeted={isTargeted}
                  isPlayable={isPlayableBoard}
                  isDimmed={isDimmedByRestriction}
                  isWinningMainLine={isWinningMini}
                  turnColorRgb={turnColorRgb}
                  lastMoveCell={
                    lastMove && lastMove.board === boardIdx ? lastMove.cell : null
                  }
                  onCellClick={(cellIdx) => onCellClick(boardIdx, cellIdx)}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

interface MiniBoardProps {
  boardIdx: number;
  cells: readonly ('' | PlayerSymbol)[];
  miniStatus: '' | PlayerSymbol | 'draw';
  mySymbol: PlayerSymbol | null;
  isTargeted: boolean;
  isPlayable: boolean;
  isDimmed: boolean;
  isWinningMainLine: boolean;
  turnColorRgb: string;
  lastMoveCell: number | null;
  onCellClick: (cellIdx: number) => void;
}

const MiniBoard = memo(function MiniBoard({
  boardIdx,
  cells,
  miniStatus,
  mySymbol,
  isTargeted,
  isPlayable,
  isDimmed,
  isWinningMainLine,
  turnColorRgb,
  lastMoveCell,
  onCellClick,
}: MiniBoardProps) {
  const shouldReduceMotion = useReducedMotion();
  const miniWinInfo = useMemo(() => {
    if (miniStatus !== 'X' && miniStatus !== 'O') return null;
    return getMiniBoardWinningLine(cells, 0);
  }, [miniStatus, cells]);

  const isConcluded = miniStatus !== '';
  const winnerRgb =
    miniStatus === 'X'
      ? 'var(--theme-primary-rgb)'
      : miniStatus === 'O'
        ? 'var(--theme-secondary-rgb)'
        : null;

  return (
    <div
      className={cn(
        'relative rounded-xl sm:rounded-2xl p-1 sm:p-1.5 transition-all duration-300 border bg-theme-bg/75 overflow-hidden',
        isDimmed && 'opacity-40',
        isWinningMainLine && 'ring-2 ring-theme-accent'
      )}
      style={{
        borderColor: isTargeted
          ? `rgba(${turnColorRgb}, 0.85)`
          : winnerRgb
            ? `rgba(${winnerRgb}, ${isWinningMainLine ? '0.9' : '0.45'})`
            : 'var(--theme-card-border)',
        boxShadow: isTargeted
          ? `0 0 18px rgba(${turnColorRgb}, 0.30), inset 0 0 12px rgba(${turnColorRgb}, 0.08)`
          : isWinningMainLine && winnerRgb
            ? `0 0 26px rgba(${winnerRgb}, 0.42)`
            : undefined,
      }}
      aria-label={`Quadrante ${QUADRANT_LABELS[boardIdx]}${
        miniStatus === 'X'
          ? ' — vencido por X'
          : miniStatus === 'O'
            ? ' — vencido por O'
            : miniStatus === 'draw'
              ? ' — empatado'
              : ''
      }`}
    >
      {/* Grade 3×3 interna (9 células) */}
      <div
        className={cn(
          'grid grid-cols-3 grid-rows-3 gap-0.5 sm:gap-1 w-full h-full transition-opacity duration-300',
          isConcluded && 'opacity-25 pointer-events-none'
        )}
      >
        {cells.map((val, cellIdx) => {
          const isLastMove = lastMoveCell === cellIdx;
          const isPartOfMiniWin = miniWinInfo?.line.includes(cellIdx) ?? false;
          const canClick = isPlayable && val === '';

          return (
            <button
              key={cellIdx}
              type="button"
              disabled={!canClick}
              onClick={() => onCellClick(cellIdx)}
              aria-label={`Quadrante ${QUADRANT_LABELS[boardIdx]}, casa ${cellIdx + 1}${
                val ? `, ocupada por ${val}` : ', vazia'
              }`}
              className={cn(
                'group relative flex items-center justify-center rounded-[5px] sm:rounded-lg border transition-all duration-150 select-none',
                val === ''
                  ? canClick
                    ? 'bg-theme-card-bg/60 border-theme-card-border/70 hover:bg-theme-card-bg hover:border-theme-primary/50 active:scale-90 cursor-pointer'
                    : 'bg-theme-card-bg/25 border-theme-card-border/40 cursor-default'
                  : 'bg-theme-card-bg/50 border-theme-card-border/60 cursor-default',
                isPartOfMiniWin && 'bg-theme-card-bg/95'
              )}
              style={
                isLastMove
                  ? {
                      boxShadow: `inset 0 0 0 1.5px rgba(${
                        val === 'X' ? 'var(--theme-primary-rgb)' : 'var(--theme-secondary-rgb)'
                      }, 0.75)`,
                    }
                  : undefined
              }
            >
              {val !== '' ? (
                <SymbolIcon
                  symbol={val}
                  animated={!isConcluded}
                  className="w-[72%] h-[72%]"
                  strokeWidth={10.5}
                />
              ) : (
                canClick &&
                mySymbol && (
                  <span className="opacity-0 group-hover:opacity-25 transition-opacity duration-150 w-[68%] h-[68%] flex items-center justify-center pointer-events-none">
                    <SymbolIcon
                      symbol={mySymbol}
                      dimmed
                      className="w-full h-full"
                      strokeWidth={9}
                    />
                  </span>
                )
              )}
            </button>
          );
        })}
      </div>

      {/* Overlay de mini-tabuleiro concluído (Vitória X / Vitória O / Empate) */}
      <AnimatePresence>
        {isConcluded && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.75 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none rounded-xl sm:rounded-2xl"
            style={{
              backgroundColor: winnerRgb
                ? `rgba(${winnerRgb}, ${isWinningMainLine ? '0.18' : '0.12'})`
                : 'rgba(var(--theme-primary-rgb), 0.04)',
            }}
          >
            {miniStatus === 'X' || miniStatus === 'O' ? (
              <SymbolIcon
                symbol={miniStatus}
                animated
                className="w-[68%] h-[68%]"
                strokeWidth={9.5}
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-theme-text-secondary/80">
                <Equal className="w-6 h-6 sm:w-8 sm:h-8" />
                <span className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wider mt-0.5">
                  Velha
                </span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

function PlayerTurnCard({
  name,
  avatar,
  symbol,
  isMe,
  isActive,
  isOffline = false,
  miniWins,
}: {
  name: string;
  avatar?: string;
  symbol: PlayerSymbol;
  isMe: boolean;
  isActive: boolean;
  isOffline?: boolean;
  miniWins: number;
}) {
  const rgbVar = symbol === 'X' ? 'var(--theme-primary-rgb)' : 'var(--theme-secondary-rgb)';
  const colorVar = symbol === 'X' ? 'var(--theme-primary)' : 'var(--theme-secondary)';

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 rounded-2xl border transition-all duration-300',
        isActive ? 'bg-theme-card-bg/90' : 'bg-theme-card-bg/40 opacity-75'
      )}
      style={{
        borderColor: isActive ? colorVar : 'var(--theme-card-border)',
        boxShadow: isActive ? `0 0 18px rgba(${rgbVar}, 0.24)` : undefined,
      }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <div
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border overflow-hidden flex items-center justify-center shrink-0 bg-theme-bg"
          style={{ borderColor: isActive ? colorVar : 'var(--theme-card-border)' }}
        >
          {avatar && avatar.includes('.') ? (
            <img src={avatar} alt={name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-xs font-bold text-theme-text">
              {avatar || name.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <span className="text-xs sm:text-sm font-semibold text-theme-text truncate">
              {name}
            </span>
            {isMe && (
              <span className="hidden sm:inline text-[10px] text-theme-text-secondary shrink-0">(Você)</span>
            )}
          </div>
          <span className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-theme-text-secondary">
            <span>
              {miniWins} {miniWins === 1 ? 'quadrante' : 'quadrantes'}
            </span>
            {isOffline && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white/10 text-white/70 text-[9px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                Offline
              </span>
            )}
          </span>
        </div>
      </div>

      <div
        className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-theme-bg/80 border flex items-center justify-center shrink-0"
        style={{
          borderColor: isActive ? `rgba(${rgbVar}, 0.6)` : 'var(--theme-card-border)',
        }}
        title={`Jogador ${symbol}`}
      >
        <SymbolIcon symbol={symbol} className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={11} />
      </div>
    </div>
  );
}
