/**
 * @fileoverview The top of an organization's Player Pool page: who they are,
 * where they play, and which leagues they run. Names and cities only; no
 * contact info is ever sent to this public page. The organization's name is
 * the page header's title, so the card doesn't repeat it.
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PublicPlayerPool } from './types';
import { dayLabel, gameLabel } from './poolText';

/** Organization summary card. */
export function PoolInfoCard({ pool }: { pool: PublicPlayerPool }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">About</CardTitle>
        <p className="text-sm text-muted-foreground">
          {pool.city}, {pool.state}
          {pool.operators.length > 0 && ` · Run by ${pool.operators.join(', ')}`}
        </p>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div>
          <p className="font-medium">Leagues</p>
          {pool.leagues.length === 0 ? (
            <p className="text-muted-foreground">No leagues running right now. Join the pool so the league operator knows you're interested.</p>
          ) : (
            <ul>
              {pool.leagues.map((l, i) => (
                <li key={i}>{dayLabel(l.day_of_week)} · {gameLabel(l.game_type)}</li>
              ))}
            </ul>
          )}
        </div>
        {pool.venues.length > 0 && (
          <div>
            <p className="font-medium">Where they play</p>
            <ul>
              {pool.venues.map((v) => (
                <li key={v.name}>{v.name}, {v.city}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
