/**
 * @fileoverview Find a League's starting list (Ed, 2026-12-08): before anything
 * is typed, show up to 10 open organizations with the most leagues running, so
 * a new player has somewhere to start instead of an empty box. Ranking lives in
 * the top_player_pools database function. Same card + row look as Rooms.
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTopPlayerPools } from '@/api/hooks/usePlayerPool';
import { PoolResultRow } from './PoolResultRow';
import { leagueCountText } from './poolText';

/** The "most active organizations" list. Renders nothing until there's one. */
export function TopOrganizations({ backTo }: { backTo?: string }) {
  const { data: pools = [] } = useTopPlayerPools();
  if (pools.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Most active organizations</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {pools.map((p) => (
            <PoolResultRow key={p.poolId} poolId={p.poolId} ownerName={p.ownerName} backTo={backTo}
              detail={`${p.city}, ${p.state} · ${leagueCountText(p.leagueCount)}`} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
