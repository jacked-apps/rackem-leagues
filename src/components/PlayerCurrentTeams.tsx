/**
 * @fileoverview "Teams this season" in a player's name popover (onboarding
 * 2.7, Ed 2026-12-22): with many teams there was no way to look at a player
 * and see where they play, which is how Robert Lipham got added twice. Loads
 * only while the popover is open.
 */
import { usePlayerCurrentTeams } from '@/api/hooks/usePlayerCurrentTeams';

interface PlayerCurrentTeamsProps {
  memberId: string;
  /** The popover is open (load now). */
  open: boolean;
}

/** The player's current teams, each with its league, or a plain "none". */
export function PlayerCurrentTeams({ memberId, open }: PlayerCurrentTeamsProps) {
  const { data: teams, isLoading } = usePlayerCurrentTeams(memberId, open);

  return (
    <div className="border-b px-4 py-2 text-sm">
      <div className="text-xs font-medium text-muted-foreground">Teams this season</div>
      {isLoading && <div className="text-muted-foreground">Loading…</div>}
      {teams?.length === 0 && <div className="text-muted-foreground">Not on a team this season</div>}
      {!!teams?.length && (
        <ul>
          {teams.map((t) => (
            <li key={t.teamId}>
              <span className="font-medium">{t.teamName}</span>
              <span className="text-muted-foreground"> · {t.leagueName}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
