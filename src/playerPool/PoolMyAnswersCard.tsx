/**
 * @fileoverview "You're in the Player Pool": what the player told the league
 * operators (leagues, nights, games, looking for, note; only the ones they
 * answered), with "Change my answers" and "Remove me from this list".
 */

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PoolLeague, PublicPlayerPool } from './types';
import { gamesLabel, leagueLabel, lookingForLabel, nightsLabel } from './poolText';

interface PoolMyAnswersCardProps {
  me: NonNullable<PublicPlayerPool['me']>;
  leagues: PoolLeague[];
  leaving: boolean;
  onChange: () => void;
  onLeave: () => void;
}

/** The in-pool summary. */
export function PoolMyAnswersCard({ me, leagues, leaving, onChange, onLeave }: PoolMyAnswersCardProps) {
  const picked = leagues.filter((l) => me.league_ids.includes(l.id)).map(leagueLabel).join(', ');
  const lines = [
    ['Leagues', picked],
    ['Nights', nightsLabel(me.nights)],
    ['Games', gamesLabel(me.games)],
    ['Looking for', lookingForLabel(me.looking_for)],
    ['Your note', me.player_note ?? ''],
  ].filter(([, text]) => text);
  return (
    <Card>
      <CardHeader><CardTitle>You're in the Player Pool</CardTitle></CardHeader>
      <CardContent className="space-y-3 text-sm">
        {lines.length === 0 && <p className="text-muted-foreground">You haven't said what you're interested in.</p>}
        {lines.map(([name, text]) => <p key={name}>{name}: {text}</p>)}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={onChange}>Change my answers</Button>
          <Button variant="ghost" isLoading={leaving} loadingText="Removing..." onClick={onLeave}>
            Remove me from this list
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
