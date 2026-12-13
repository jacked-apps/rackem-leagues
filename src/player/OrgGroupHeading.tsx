/**
 * @fileoverview The organization heading above its teams on My Teams
 * (Ed, 2026-12-13). Where the Player Pool is on (not production yet), the name
 * opens the organization's page (`/pool/:poolId`: who runs it, its leagues,
 * and, for a player in its pool, Message and "Remove me"). A chevron marks it
 * as tappable, so that never rests on color alone.
 *
 * In production, and for a closed pool the player isn't in, it is just the name.
 */

import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

interface OrgGroupHeadingProps {
  organizationName: string;
  /** The pool page to open, or null for a plain heading. */
  poolId: string | null;
  /** In the pool with no team here yet: says so under the name. */
  poolOnly: boolean;
}

/** Organization name, tappable when there is a page to open. */
export function OrgGroupHeading({ organizationName, poolId, poolOnly }: OrgGroupHeadingProps) {
  const name = <h2 className="text-lg font-semibold text-foreground">{organizationName}</h2>;
  return (
    <div>
      {poolId ? (
        // state.back: the organization page's Back returns here, not to Find a League.
        <Link to={`/pool/${poolId}`} state={{ back: '/my-teams' }} className="inline-flex items-center gap-1 hover:underline">
          {name}
          <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden />
        </Link>
      ) : (
        name
      )}
      {poolOnly && (
        <p className="text-sm text-muted-foreground">You're in their Player Pool. No team yet.</p>
      )}
    </div>
  );
}
