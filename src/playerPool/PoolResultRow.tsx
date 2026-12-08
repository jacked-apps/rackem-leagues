/**
 * @fileoverview One organization in a Find a League list: name, a small detail
 * line (city plus why it matched, or how many leagues are running), and an
 * Open button to its Player Pool page. Same row look as the Rooms list
 * (src/rooms/RoomListRow.tsx): goes inside a `<ul className="divide-y">`.
 * Shared by the search results and the "most active" starting list.
 */

import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { HighlightMatch } from '@/components/HighlightMatch';

interface PoolResultRowProps {
  poolId: string;
  ownerName: string;
  /** e.g. "Mesa, AZ · Matched Venue: Sam's" or "Mesa, AZ · 3 leagues running". */
  detail: string;
  /** Where the organization page's Back arrow should return (this list, with its search). */
  backTo?: string;
  /** The search typed, to mark where each result matched (blank = no marks). */
  query?: string;
}

/** Compact list row linking to `/pool/:poolId`. */
export function PoolResultRow({ poolId, ownerName, detail, backTo, query = '' }: PoolResultRowProps) {
  return (
    <li className="flex items-center justify-between gap-2 py-2">
      <div className="min-w-0">
        <p className="font-medium"><HighlightMatch text={ownerName} query={query} /></p>
        <p className="text-xs text-muted-foreground"><HighlightMatch text={detail} query={query} /></p>
      </div>
      <Button asChild variant="outline" size="sm">
        <Link to={`/pool/${poolId}`} state={backTo ? { back: backTo } : undefined} aria-label={`Open ${ownerName}`}>
          Open
        </Link>
      </Button>
    </li>
  );
}
