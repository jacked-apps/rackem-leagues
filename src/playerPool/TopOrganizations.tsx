/**
 * @fileoverview Find a League's starting list (Ed, 2026-12-08): before anything
 * is typed, show up to 10 open organizations with the most leagues running, so
 * a new player has somewhere to start instead of an empty box. Ranking lives in
 * the top_player_pools database function. Same tappable cards as the search
 * results.
 */

import { useTopPlayerPools } from '@/api/hooks/usePlayerPool';
import { PoolResultCard } from './PoolResultCard';
import { leagueCountText } from './poolText';

/** The "most active organizations" list. Renders nothing until there's one. */
export function TopOrganizations({ backTo }: { backTo?: string }) {
  const { data: pools = [] } = useTopPlayerPools();
  if (pools.length === 0) return null;
  return (
    <div className="space-y-2">
      <h2 className="text-sm font-medium">Most active organizations</h2>
      {pools.map((p) => (
        <PoolResultCard key={p.poolId} poolId={p.poolId} ownerName={p.ownerName} backTo={backTo}
          detail={`${p.city}, ${p.state} · ${leagueCountText(p.leagueCount)}`} />
      ))}
    </div>
  );
}
