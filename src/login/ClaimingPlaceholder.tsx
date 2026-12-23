/**
 * @fileoverview "Claiming a placeholder profile" on the claim screen (Ed
 * 2026-12-23). Before, it said "Has played games" (no number), "Handicap: 40"
 * (a starting value with no context) and never said what a placeholder is,
 * so a new player could think they were taking over someone else's stats.
 *
 * Now: the heading names it a placeholder, with a (?) saying what that is;
 * the games are counted per league, with a (?) saying claiming keeps them;
 * "No games played yet" when there are none. The handicap is left off: the
 * one we had is a starting value, not their handicap in the team's league.
 */
import { useQuery } from '@tanstack/react-query';
import { InfoButton } from '@/components/InfoButton';
import { fetchPlaceholderGames } from '@/api/queries/placeholderGames';

interface ClaimingPlaceholderProps {
  memberId: string;
  firstName: string;
  lastName: string;
  nickname?: string | null;
}

/** Who is being claimed, and what comes with it. */
export function ClaimingPlaceholder({ memberId, firstName, lastName, nickname }: ClaimingPlaceholderProps) {
  const { data: leagues } = useQuery({
    queryKey: ['claim', 'placeholderGames', memberId],
    queryFn: () => fetchPlaceholderGames(memberId),
  });

  return (
    <div className="text-center space-y-2">
      <div className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        Claiming a placeholder profile
        <InfoButton title="What's a placeholder?" size="sm">
          A placeholder is a stand-in your team uses for a player until they join the app. Claiming it makes it
          yours: same name on the roster, now with your own account.
        </InfoButton>
      </div>
      <p className="text-lg font-semibold">
        {firstName}{nickname ? ` "${nickname}" ` : ' '}{lastName}
      </p>
      {leagues && leagues.length === 0 && <p className="text-sm text-muted-foreground">No games played yet</p>}
      {!!leagues?.length && (
        <div className="text-sm">
          {leagues.map((l) => (
            <p key={l.leagueName}>
              {firstName} has played {l.games} {l.games === 1 ? 'game' : 'games'} in {l.leagueName}
            </p>
          ))}
          <div className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            They come with you
            <InfoButton title="Your games and stats" size="sm">
              Claiming this profile keeps those games, your stats and your handicap, so you don&apos;t start over.
            </InfoButton>
          </div>
        </div>
      )}
    </div>
  );
}
