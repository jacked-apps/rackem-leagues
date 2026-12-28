/**
 * @fileoverview The organization heading above its teams on My Teams
 * (Ed, 2026-12-13). The name opens the organization's page (`/pool/:poolId`: who runs it, its leagues,
 * and, for a player in its pool, Message and "Remove me"). It looks like the
 * app's other links (Ed 2026-12-28: a > arrow read as an accordion): blue AND
 * underlined, so it never rests on colour alone.
 *
 * For a closed pool the player isn't in, it is just the name (that page would
 * show "not found" to them).
 */

import { Link } from 'react-router-dom';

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
  const linkName = <h2 className="text-lg font-semibold">{organizationName}</h2>;
  return (
    <div>
      {poolId ? (
        // state.back: the organization page's Back returns here, not to Find a League.
        <Link to={`/pool/${poolId}`} state={{ back: '/my-teams' }} className="inline-block text-primary underline underline-offset-4">
          {linkName}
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
