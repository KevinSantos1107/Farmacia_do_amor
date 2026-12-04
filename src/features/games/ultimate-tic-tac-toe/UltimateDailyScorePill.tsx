import { cn } from '../../../shared/utils/cn';

interface UltimateDailyScorePillProps {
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
 * Placar minimalista do dia adaptado 100% aos tokens de tema do site.
 * Zera à meia-noite (com preservação de sessão contínua em andamento).
 */
export function UltimateDailyScorePill({
  myName,
  partnerName,
  myWins,
  partnerWins,
  className,
}: UltimateDailyScorePillProps) {
  const myLeading = myWins > partnerWins;
  const partnerLeading = partnerWins > myWins;

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 px-3 py-1 rounded-full bg-theme-card-bg/60 border border-theme-card-border backdrop-blur-md text-[11px] sm:text-xs text-theme-text-secondary tabular-nums select-none',
        className
      )}
      title="Placar de hoje (zera à meia-noite)"
    >
      <span className="text-[10px] uppercase tracking-wider text-theme-text-secondary/75 font-semibold">
        Hoje
      </span>
      <span className="w-px h-3 bg-theme-card-border" aria-hidden="true" />
      <span className="flex items-center gap-1.5 font-medium">
        <span className={cn('truncate max-w-[74px]', myLeading ? 'text-theme-text font-semibold' : 'text-theme-text-secondary')}>
          {getShortName(myName)}
        </span>
        <span
          className={cn(
            'font-bold text-xs sm:text-sm',
            myLeading ? 'text-theme-primary' : 'text-theme-text'
          )}
        >
          {myWins}
        </span>
        <span className="text-theme-text-secondary/50 font-normal">×</span>
        <span
          className={cn(
            'font-bold text-xs sm:text-sm',
            partnerLeading ? 'text-theme-secondary' : 'text-theme-text'
          )}
        >
          {partnerWins}
        </span>
        <span className={cn('truncate max-w-[74px]', partnerLeading ? 'text-theme-text font-semibold' : 'text-theme-text-secondary')}>
          {getShortName(partnerName)}
        </span>
      </span>
    </div>
  );
}
