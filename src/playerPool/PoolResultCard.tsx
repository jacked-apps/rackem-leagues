/**
 * @fileoverview One organization on Find a League: name, then a detail line
 * (city plus why it matched, or how many leagues are running). Tapping it
 * opens the organization's Player Pool page. Shared by the search results and
 * the "most active" starting list.
 */

import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

interface PoolResultCardProps {
  poolId: string;
  ownerName: string;
  /** e.g. "Mesa, AZ · Matched Venue: Sam's" or "Mesa, AZ · 3 leagues running". */
  detail: string;
}

/** Tappable organization card linking to `/pool/:poolId`. */
export function PoolResultCard({ poolId, ownerName, detail }: PoolResultCardProps) {
  return (
    <Link to={`/pool/${poolId}`} className="block">
      <Card className="hover:border-primary/50 transition-all">
        <CardHeader className="flex flex-row items-center gap-3 py-3">
          <MapPin className="h-5 w-5 shrink-0 text-primary" />
          <div>
            <CardTitle className="text-base">{ownerName}</CardTitle>
            <CardDescription>{detail}</CardDescription>
          </div>
        </CardHeader>
      </Card>
    </Link>
  );
}
