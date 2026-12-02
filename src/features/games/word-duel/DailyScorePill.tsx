import { cn } from '../../../shared/utils/cn';

interface DailyScorePillProps {
  myName: string;
  partnerName: string;
  myWins: number;
  partnerWins: number;
  className?: string;
}

function getShortName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '?';
  const first = trimmed.split(/\s+/)[0];
  return first.length > 10 ? `${first.slice(0, 9)}…` : first;
}

/**
 * Placar minimalista do dia exibido fora da tela final (Lobby, Setup e Batalha).
 * Discreto para manter o foco no tabuleiro e lembrar que zera à meia-noite.
 */
export function DailyScorePill({
  myName,
  partnerName,
  myWins,
  partnerWins,
  className,
}: DailyScorePillProps) {
  const myLeading = myWins > partnerWins;
  const partnerLeading = partnerWins > myWins;

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 backdrop-blur-md text-[11px] sm:text-xs text-white/75 tabular-nums select-none',
        className
      )}
      title="Placar de hoje (zera à meia-noite)"
    >
      <span className="text-[10px] uppercase tracking-wider text-white/40 font-semibold">
        Hoje
      </span>
      <span className="w-px h-3 bg-white/10" aria-hidden="true" />
      <span className="flex items-center gap-1.5 font-medium">
        <span className={cn('truncate max-w-[74px]', myLeading ? 'text-white' : 'text-white/65')}>
          {getShortName(myName)}
        </span>
        <span
          className={cn(
            'font-bold text-xs sm:text-sm',
            myLeading ? 'text-amber-300' : 'text-white/90'
          )}
        >
          {myWins}
        </span>
        <span className="text-white/30 font-normal">×</span>
        <span
          className={cn(
            'font-bold text-xs sm:text-sm',
            partnerLeading ? 'text-indigo-300' : 'text-white/90'
          )}
        >
          {partnerWins}
        </span>
        <span className={cn('truncate max-w-[74px]', partnerLeading ? 'text-white' : 'text-white/65')}>
          {getShortName(partnerName)}
        </span>
      </span>
    </div>
  );
}
