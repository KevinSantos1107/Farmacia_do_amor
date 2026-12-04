import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Spinner } from '../../../shared/ui/Spinner';
import { useUltimateTicTacToe } from './useUltimateTicTacToe';
import { UltimateTicTacToeLobby } from './UltimateTicTacToeLobby';
import { UltimateTicTacToeBoard } from './UltimateTicTacToeBoard';
import { UltimateTicTacToeGameOver } from './UltimateTicTacToeGameOver';
import type { PlayerSymbol } from './types';

interface UltimateTicTacToeGameProps {
  onClose?: () => void;
  registerLeaveGame?: (fn: (() => void) | null) => void;
}

export function UltimateTicTacToeGame({ registerLeaveGame }: UltimateTicTacToeGameProps = {}) {
  const shouldReduceMotion = useReducedMotion();
  const {
    myPlayerId,
    partnerId,
    myDisplayName,
    partnerDisplayName,
    playerAvatar,
    partnerAvatar,
    partnerPresence,
    room,
    status,
    isInviting,
    loading,
    isSubmitting,
    errorMsg,
    mySymbol,
    partnerSymbol,
    boardState,
    isMyTurn,
    winnerPlayerId,
    isWinner,
    isDraw,
    myRematchReady,
    partnerRematchReady,
    dailyScore,
    endGameProposal,
    leftBy,
    leftAt,
    chooseSymbol,
    startMatch,
    cancelInvite,
    leaveGame,
    forceEndGame,
    proposeEndGame,
    acceptEndGame,
    rejectEndGame,
    returnToGame,
    makeMove,
    playAgain,
  } = useUltimateTicTacToe();

  // Registra o handler para quando o modal fechar via botão X (somente em partida ativa)
  const isInGame = status === 'playing' && !leftBy;
  useEffect(() => {
    if (!registerLeaveGame) return;
    if (isInGame) {
      registerLeaveGame(leaveGame);
    } else {
      registerLeaveGame(null);
    }
  }, [isInGame, registerLeaveGame, leaveGame]);

  // Se o jogador voltou para a tela enquanto estava marcado como leftBy, limpa automaticamente
  useEffect(() => {
    if (room?.leftBy === myPlayerId && status === 'playing') {
      returnToGame();
    }
  }, [room?.leftBy, myPlayerId, status, returnToGame]);

  // Contagem regressiva de 60s quando o parceiro sai no meio da partida
  const [partnerLeftCountdown, setPartnerLeftCountdown] = useState(60);
  useEffect(() => {
    if (leftBy !== partnerId || !leftAt || status !== 'playing') {
      setPartnerLeftCountdown(60);
      return;
    }
    const updateRemaining = () => {
      const elapsed = Math.floor((Date.now() - leftAt) / 1000);
      const remaining = Math.max(0, 60 - elapsed);
      setPartnerLeftCountdown(remaining);
      if (remaining === 0) {
        forceEndGame();
      }
    };
    updateRemaining();
    const interval = setInterval(updateRemaining, 1000);
    return () => clearInterval(interval);
  }, [leftBy, partnerId, leftAt, status, forceEndGame]);

  // Piscada translúcida minimalista e silenciosa ao trocar de turno
  const [turnFlash, setTurnFlash] = useState<{ symbol: PlayerSymbol; key: number } | null>(null);
  const prevTurnRef = useRef<{ status: string; turn: PlayerSymbol; round: number } | null>(null);

  useEffect(() => {
    const round = room?.roundNumber ?? 1;
    if (boardState.status !== 'playing') {
      prevTurnRef.current = null;
      setTurnFlash(null);
      return;
    }

    const prev = prevTurnRef.current;
    if (
      prev &&
      prev.status === 'playing' &&
      prev.round === round &&
      prev.turn !== boardState.currentTurn &&
      boardState.moveCount > 0
    ) {
      setTurnFlash({ symbol: boardState.currentTurn, key: Date.now() });
      const timer = setTimeout(() => setTurnFlash(null), 580);
      prevTurnRef.current = { status: boardState.status, turn: boardState.currentTurn, round };
      return () => clearTimeout(timer);
    }

    prevTurnRef.current = { status: boardState.status, turn: boardState.currentTurn, round };
  }, [boardState.status, boardState.currentTurn, boardState.moveCount, room?.roundNumber]);

  // Atraso de 1.1s para permitir ver o último mini-tabuleiro e a linha vencedora antes do modal final
  const [showGameOver, setShowGameOver] = useState(false);
  useEffect(() => {
    if (status === 'finished') {
      const timer = setTimeout(() => setShowGameOver(true), 1100);
      return () => clearTimeout(timer);
    }
    setShowGameOver(false);
  }, [status]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 py-16 gap-3">
        <Spinner size="lg" />
        <span className="text-sm text-theme-text-secondary">Conectando à sala...</span>
      </div>
    );
  }

  const isPartnerLeft = leftBy === partnerId && status === 'playing';
  const winnerDisplayName = winnerPlayerId === myPlayerId ? myDisplayName : partnerDisplayName;

  const myMiniWins = mySymbol
    ? boardState.miniBoards.filter((m) => m === mySymbol).length
    : 0;
  const partnerMiniWins = partnerSymbol
    ? boardState.miniBoards.filter((m) => m === partnerSymbol).length
    : 0;

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-0">
      {/* Piscada translúcida de troca de turno (sem som, cores do tema) */}
      <AnimatePresence>
        {turnFlash && !shouldReduceMotion && (
          <motion.div
            key={turnFlash.key}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, times: [0, 0.25, 1], ease: 'easeOut' }}
            className="fixed inset-0 pointer-events-none z-40"
            style={{
              background: `radial-gradient(circle at center, rgba(${
                turnFlash.symbol === 'X'
                  ? 'var(--theme-primary-rgb)'
                  : 'var(--theme-secondary-rgb)'
              }, 0.05) 28%, rgba(${
                turnFlash.symbol === 'X'
                  ? 'var(--theme-primary-rgb)'
                  : 'var(--theme-secondary-rgb)'
              }, 0.22) 100%)`,
            }}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Confirmação mútua de encerramento de partida (padrão do Sincronia) */}
      <AnimatePresence>
        {endGameProposal && status === 'playing' && (
          <div className="fixed inset-0 z-[99998] flex items-center justify-center bg-theme-bg/85 backdrop-blur-md p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm sm:max-w-md bg-theme-card-bg border border-theme-card-border rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col items-center gap-4 text-center"
            >
              {endGameProposal.by === myPlayerId ? (
                <>
                  <h3 className="text-xl sm:text-2xl font-bold text-theme-text">Aguardando...</h3>
                  <p className="text-theme-text-secondary text-xs sm:text-sm">
                    Esperando resposta de {partnerDisplayName} para encerrar a partida.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void rejectEndGame();
                    }}
                    className="mt-2 w-full py-3 sm:py-3.5 rounded-2xl text-sm sm:text-base font-semibold text-theme-text bg-theme-bg/60 hover:bg-theme-bg border border-theme-card-border transition-all active:scale-95 cursor-pointer"
                  >
                    Cancelar pedido
                  </button>
                </>
              ) : (
                <>
                  <h3 className="text-xl sm:text-2xl font-bold text-theme-text">Encerrar partida?</h3>
                  <p className="text-theme-text-secondary text-xs sm:text-sm">
                    {partnerDisplayName} pediu para encerrar a partida. Aceitar?
                  </p>
                  <div className="flex gap-3 w-full mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        void rejectEndGame();
                      }}
                      className="flex-1 py-3 sm:py-3.5 rounded-2xl text-sm sm:text-base font-semibold text-theme-text bg-theme-bg/60 hover:bg-theme-bg border border-theme-card-border transition-all active:scale-95 cursor-pointer"
                    >
                      Continuar jogando
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void acceptEndGame();
                      }}
                      className="flex-1 py-3 sm:py-3.5 rounded-2xl text-sm sm:text-base font-semibold text-theme-secondary bg-theme-secondary/15 hover:bg-theme-secondary/25 border border-theme-secondary/35 transition-all active:scale-95 cursor-pointer"
                    >
                      Encerrar
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Banner de Parceiro Saiu (padrão do site) */}
      {isPartnerLeft && (
        <div className="fixed inset-0 z-[99998] flex items-center justify-center bg-theme-bg/85 backdrop-blur-md p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm sm:max-w-md bg-theme-card-bg border border-theme-card-border rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col items-center gap-4 text-center"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-theme-bg/60 flex items-center justify-center overflow-hidden border border-theme-card-border">
              {partnerAvatar ? (
                <img
                  src={partnerAvatar}
                  alt={partnerDisplayName}
                  className="w-full h-full object-cover opacity-50 grayscale"
                />
              ) : (
                <span className="text-2xl sm:text-3xl font-bold opacity-50 text-theme-text">
                  {partnerDisplayName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-theme-text">
              {partnerDisplayName} saiu da partida.
            </h3>
            <p className="text-theme-text-secondary text-xs sm:text-sm">
              Aguardando retorno... ({partnerLeftCountdown}s)
            </p>
            <button
              type="button"
              onClick={forceEndGame}
              className="mt-2 w-full py-3 sm:py-3.5 rounded-2xl text-sm sm:text-base font-semibold text-theme-secondary bg-theme-secondary/10 hover:bg-theme-secondary/20 border border-theme-secondary/30 transition-all active:scale-95 cursor-pointer"
            >
              Encerrar Partida
            </button>
          </motion.div>
        </div>
      )}

      {(status === 'lobby' || status === 'inviting') && (
        <div className="flex-1 flex items-center justify-center overflow-y-auto no-scrollbar">
          <UltimateTicTacToeLobby
            playerName={myDisplayName}
            partnerName={partnerDisplayName}
            playerAvatar={playerAvatar}
            partnerAvatar={partnerAvatar}
            partnerPresence={partnerPresence}
            isInviting={isInviting}
            mySymbol={mySymbol}
            partnerSymbol={partnerSymbol}
            dailyScore={dailyScore}
            errorMsg={errorMsg}
            onChooseSymbol={chooseSymbol}
            onStart={startMatch}
            onCancelInvite={cancelInvite}
          />
        </div>
      )}

      {(status === 'playing' || status === 'finished') && (
        <div className="flex-1 min-h-0 flex flex-col justify-center py-1 sm:py-2 overflow-y-auto no-scrollbar">
          <UltimateTicTacToeBoard
            boardState={boardState}
            mySymbol={mySymbol}
            myDisplayName={myDisplayName}
            partnerDisplayName={partnerDisplayName}
            myAvatar={playerAvatar}
            partnerAvatar={partnerAvatar}
            xPlayerId={room?.xPlayerId ?? null}
            oPlayerId={room?.oPlayerId ?? null}
            myPlayerId={myPlayerId}
            isMyTurn={isMyTurn}
            isSubmitting={isSubmitting}
            errorMsg={errorMsg}
            dailyScore={dailyScore}
            onCellClick={(b, c) => {
              void makeMove(b, c);
            }}
            onProposeEndGame={
              isInGame
                ? () => {
                    void proposeEndGame();
                  }
                : undefined
            }
          />
        </div>
      )}

      <UltimateTicTacToeGameOver
        isOpen={showGameOver}
        isWinner={isWinner}
        isDraw={isDraw}
        winnerDisplayName={winnerDisplayName}
        myPlayerId={myPlayerId}
        partnerId={partnerId}
        myDisplayName={myDisplayName}
        partnerDisplayName={partnerDisplayName}
        myAvatar={playerAvatar}
        partnerAvatar={partnerAvatar}
        mySymbol={mySymbol}
        partnerSymbol={partnerSymbol}
        myMiniWins={myMiniWins}
        partnerMiniWins={partnerMiniWins}
        myRematchReady={myRematchReady}
        partnerRematchReady={partnerRematchReady}
        dailyScore={dailyScore}
        onPlayAgain={() => {
          void playAgain();
        }}
        onBackToLobby={() => {
          void forceEndGame();
        }}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
