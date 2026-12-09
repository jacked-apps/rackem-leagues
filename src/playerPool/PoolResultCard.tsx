/**
 * @fileoverview One organization on Find a League: name, then a detail line
 * (city plus why it matched, or how many leagues are running). The whole card
 * is the link to the organization's Player Pool page (Ed, 2026-12-08: tap the
 * card, no separate Open button). Shared by the search results and the "most
 * active" starting list.
 *
 * Phone padding is handled app-wide on its own branch (list item
 * docs/list/2026-12-08-mobile-card-padding.md), not here.
 */

import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { HighlightMatch } from '@/components/HighlightMatch';

interface PoolResultCardProps {
  poolId: string;
  ownerName: string;
  /** e.g. "Mesa, AZ · Matched Venue: " or "Mesa, AZ · 3 leagues running". Never marked. */
  detail: string;
  /**
   * The value that matched (e.g. "Sam's Billiards"), shown right after
   * `detail`. Only this and the name are marked, so our own words ("Matched",
   * "Venue:") never light up when the search happens to contain them.
   */
  matchedValue?: string;
  /** Where the organization page's Back arrow should return (this list, with its search). */
  backTo?: string;
  /** The search typed, to mark where each result matched (blank = no marks). */
  query?: string;
}

/** Tappable organization card linking to `/pool/:poolId`. */
export function PoolResultCard({ poolId, ownerName, detail, matchedValue, backTo, query = '' }: PoolResultCardProps) {
  return (
    <Link to={`/pool/${poolId}`} state={backTo ? { back: backTo } : undefined} className="block">
      <Card className="hover:border-primary/50 transition-all">
        <CardHeader className="flex flex-row items-center gap-3 py-3">
          <MapPin className="h-5 w-5 shrink-0 text-primary" />
          <div>
            <CardTitle className="text-base"><HighlightMatch text={ownerName} query={query} /></CardTitle>
            <CardDescription>
              {detail}
              {matchedValue && <HighlightMatch text={matchedValue} query={query} />}
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
    </Link>
  );
}
