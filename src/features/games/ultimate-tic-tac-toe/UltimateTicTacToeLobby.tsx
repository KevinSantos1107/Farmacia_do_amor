import { useState } from 'react';
import { motion } from 'framer-motion';
import { Grid3X3 } from 'lucide-react';
import { UltimateDailyScorePill } from './UltimateDailyScorePill';
import { SymbolIcon } from './SymbolIcon';
import { cn } from '../../../shared/utils/cn';
import type { SyncPresenceState } from '../sync/components/SyncPresenceBeacon';
import type { PlayerSymbol } from './types';

interface UltimateTicTacToeLobbyProps {
  playerName: string;
  partnerName: string;
  playerAvatar?: string;
  partnerAvatar?: string;
  partnerPresence?: SyncPresenceState;
  isInviting?: boolean;
  mySymbol: PlayerSymbol | null;
  partnerSymbol: PlayerSymbol | null;
  dailyScore?: {
    myWins: number;
    partnerWins: number;
  };
  errorMsg?: string | null;
  onChooseSymbol: (symbol: PlayerSymbol) => Promise<void>;
  onStart: () => Promise<void>;
  onCancelInvite?: () => Promise<void>;
}

export function UltimateTicTacToeLobby({
  playerName,
  partnerName,
  playerAvatar,
  partnerAvatar,
  partnerPresence = 'offline',
  isInviting = false,
  mySymbol,
  partnerSymbol,
  dailyScore,
  errorMsg,
  onChooseSymbol,
  onStart,
  onCancelInvite,
}: UltimateTicTacToeLobbyProps) {
  const [starting, setStarting] = useState(false);
  const [pickingSymbol, setPickingSymbol] = useState(false);

  const isOffline = partnerPresence === 'offline';

  const handleChooseSymbol = async (symbol: PlayerSymbol) => {
    if (pickingSymbol || isInviting) return;
    setPickingSymbol(true);
    try {
      await onChooseSymbol(symbol);
    } finally {
      setPickingSymbol(false);
    }
  };

  const handleStart = async () => {
    if (isOffline) return;
    setStarting(true);
    try {
      await onStart();
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center p-3 sm:p-6 md:p-8 max-w-4xl mx-auto">
      {/* Background Orbs — adaptados ao tema */}
      <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-[var(--theme-primary)] opacity-20 rounded-full blur-[100px] -z-10 mix-blend-screen animate-pulse pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-[var(--theme-accent)] opacity-20 rounded-full blur-[80px] -z-10 mix-blend-screen animate-pulse delay-1000 pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl flex flex-col items-center gap-5 sm:gap-6 md:gap-8"
      >
        {/* Header Hero */}
        <div className="text-center space-y-2.5 sm:space-y-3">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="inline-block px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md mb-1"
          >
            <span className="text-white/80 text-[11px] sm:text-xs font-medium tracking-widest uppercase">
              Estratégia em Tempo Real
            </span>
          </motion.div>
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-serif font-bold text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-white/70">
            Jogo da Velha Supreme
          </h2>
          <p className="text-white/60 text-xs sm:text-sm md:text-base max-w-md mx-auto">
            Um tabuleiro 3×3 dentro de outro. Cada jogada define onde o outro terá que jogar em seguida!
          </p>
        </div>

        {/* Área de Jogadores + Papéis X / O */}
        <div className="flex flex-col items-center gap-4 w-full p-5 sm:p-6 md:p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl shadow-2xl">
          <div className="flex flex-row items-center justify-center gap-5 sm:gap-8 md:gap-12 w-full">
            <PlayerBadge
              name={playerName}
              presence="game"
              avatarUrl={playerAvatar}
              symbol={mySymbol}
            />

            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-white/5 shrink-0"
            >
              <Grid3X3 className="w-4 h-4 text-[var(--theme-primary)] opacity-80" />
            </motion.div>

            <PlayerBadge
              name={partnerName}
              presence={partnerPresence}
              avatarUrl={partnerAvatar}
              symbol={partnerSymbol}
            />
          </div>

          {/* Escolha de símbolo (X ou O) no próprio lobby */}
          <div className="w-full pt-3 border-t border-white/10 flex items-center justify-center gap-2.5">
            <span className="text-xs text-white/55 font-medium">Seu símbolo:</span>
            <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-black/30 border border-white/10">
              {(['X', 'O'] as const).map((sym) => {
                const isSelected = mySymbol === sym;
                return (
                  <button
                    key={sym}
                    type="button"
                    disabled={pickingSymbol || isInviting}
                    onClick={() => {
                      void handleChooseSymbol(sym);
                    }}
                    aria-label={`Escolher ${sym}`}
                    aria-pressed={isSelected}
                    className={cn(
                      'w-9 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
                      isSelected
                        ? 'bg-white/15 border shadow-sm scale-105'
                        : 'opacity-55 hover:opacity-100 hover:bg-white/5 border border-transparent'
                    )}
                    style={
                      isSelected
                        ? {
                            borderColor:
                              sym === 'X' ? 'var(--theme-primary)' : 'var(--theme-secondary)',
                          }
                        : undefined
                    }
                  >
                    <SymbolIcon symbol={sym} className="w-4 h-4" strokeWidth={12} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Placar Minimalista do Dia */}
        {dailyScore && (
          <UltimateDailyScorePill
            myName={playerName}
            partnerName={partnerName}
            myWins={dailyScore.myWins}
            partnerWins={dailyScore.partnerWins}
          />
        )}

        {/* Ação principal */}
        <div className="flex flex-col gap-3 w-full max-w-sm">
          <button
            type="button"
            onClick={handleStart}
            disabled={starting || isOffline}
            className="group relative w-full py-3.5 sm:py-4 rounded-2xl font-semibold text-sm sm:text-base text-white transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed overflow-hidden shadow-lg cursor-pointer"
            aria-label="Iniciar partida"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-[var(--theme-primary)] to-[var(--theme-accent)] opacity-90 group-hover:opacity-100 transition-opacity" />
            <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div
              className="relative flex items-center justify-center gap-2"
              style={{ textShadow: '0 1px 4px rgba(0,0,0,0.5)' }}
            >
              <Grid3X3 className="w-4 h-4" />
              {starting
                ? 'Iniciando…'
                : isOffline
                  ? `Aguardando ${partnerName}...`
                  : partnerPresence === 'site'
                    ? `Convidar ${partnerName}`
                    : 'Iniciar Partida'}
            </div>
          </button>

          {errorMsg && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-4 py-2 rounded-xl text-center">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Mensagens de estado padronizadas com as demais salas */}
        {isInviting && (
          <div className="flex flex-col items-center gap-3">
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="text-[var(--theme-primary)] font-medium text-sm bg-[var(--theme-primary)]/10 px-6 py-2 rounded-full text-center"
              aria-live="polite"
            >
              Convite enviado para {partnerName}… aguardando resposta
            </motion.p>
            {onCancelInvite && (
              <button
                type="button"
                onClick={onCancelInvite}
                className="text-xs text-white/40 hover:text-white/80 transition-colors cursor-pointer"
              >
                Cancelar convite
              </button>
            )}
          </div>
        )}
        {!isInviting && partnerPresence === 'offline' && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="text-[var(--theme-primary)] font-medium text-sm bg-[var(--theme-primary)]/10 px-6 py-2 rounded-full text-center"
            aria-live="polite"
          >
            Aguardando {partnerName} conectar…
          </motion.p>
        )}
        {!isInviting && partnerPresence === 'game' && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="text-emerald-400 font-medium text-sm bg-emerald-500/10 border border-emerald-500/20 px-6 py-2 rounded-full text-center"
            aria-live="polite"
          >
            {partnerName} está na sala! Prontos para jogar.
          </motion.p>
        )}
      </motion.div>
    </div>
  );
}

// ─── PlayerBadge (cores de presença idênticas às demais salas de espera) ────

function PlayerBadge({
  name,
  presence,
  avatarUrl,
  symbol,
}: {
  name: string;
  presence: SyncPresenceState;
  avatarUrl?: string;
  symbol: PlayerSymbol | null;
}) {
  const online = presence === 'game' || presence === 'site';
  const colorClass =
    presence === 'game'
      ? 'bg-green-500'
      : presence === 'site'
        ? 'bg-yellow-400'
        : 'bg-gray-500';
  const label =
    presence === 'game' ? 'No jogo' : presence === 'site' ? 'No site' : 'Offline';

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        {online && (
          <motion.div
            animate={{ opacity: [0.3, 0.7, 0.3] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="absolute inset-0 rounded-full blur-md"
            style={{ backgroundColor: 'var(--theme-primary)' }}
          />
        )}
        <div
          className="relative w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center text-2xl font-serif font-bold border-2 backdrop-blur-md overflow-hidden z-10"
          style={{
            borderColor: online ? 'var(--theme-primary)' : 'rgba(255,255,255,0.1)',
            background: online
              ? 'rgba(var(--theme-primary-rgb), 0.15)'
              : 'rgba(255,255,255,0.02)',
            color: online ? 'var(--theme-primary)' : 'rgba(255,255,255,0.3)',
          }}
        >
          {avatarUrl ? (
            <img src={avatarUrl} alt={name} className="w-full h-full object-cover" />
          ) : (
            name.charAt(0).toUpperCase()
          )}
        </div>

        {/* Badge do símbolo sorteado (X ou O) */}
        {symbol && (
          <div
            className="absolute -top-1.5 -right-1.5 z-20 w-7 h-7 rounded-full bg-[#121212] border flex items-center justify-center shadow-md"
            style={{
              borderColor:
                symbol === 'X' ? 'var(--theme-primary)' : 'var(--theme-secondary)',
            }}
            title={`Símbolo: ${symbol}`}
          >
            <SymbolIcon symbol={symbol} className="w-4 h-4" strokeWidth={12} />
          </div>
        )}

        {/* Status indicator — idêntico ao Lobby.tsx e WordDuelLobby.tsx */}
        <div className="absolute -bottom-1 -right-1 z-20 w-5 h-5 rounded-full bg-[#121212] flex items-center justify-center">
          <div className={`w-3 h-3 rounded-full flex items-center justify-center ${colorClass}`}>
            {online && (
              <motion.div
                animate={{ scale: [1, 2], opacity: [0.5, 0] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className={`absolute w-full h-full rounded-full ${colorClass}`}
              />
            )}
          </div>
        </div>
      </div>

      <div className="text-center">
        <span className="text-sm font-medium text-white/90 truncate max-w-[90px] block">
          {name}
        </span>
        <span
          className={`text-xs ${
            presence === 'game'
              ? 'text-green-400'
              : presence === 'site'
                ? 'text-yellow-400'
                : 'text-white/30'
          }`}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
