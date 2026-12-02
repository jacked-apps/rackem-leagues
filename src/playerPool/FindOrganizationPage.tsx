/**
 * @fileoverview Find a League (`/find`), the Player Pool search page (U3).
 *
 * Public: anyone can search, signed in or not. One box, type anything: the
 * organization's name, the league operator's name, a venue, a city or a zip.
 * Each result says what matched, so a hit on a venue name isn't confusing.
 * Tapping a result opens the organization's page (`/pool/:poolId`, U4), where
 * the player joins its Player Pool. Only OPEN pools are searchable.
 *
 * GATED: the route and the Home card exist only outside production
 * (docs/list/2026-12-01-gated-player-pool.md).
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MapPin } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { PageHeader } from '@/components/PageHeader';
import { usePlayerPoolSearch } from '@/api/hooks/usePlayerPool';

/** Wait this long after the last keystroke before searching. */
const DEBOUNCE_MS = 300;

/** The search page. */
export function FindOrganizationPage() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');

  // Search after typing pauses, not on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [text]);

  const { data: results = [], isFetching, isError } = usePlayerPoolSearch(query);
  const tooShort = query.length < 2;

  return (
    <div className="min-h-screen bg-muted">
      <PageHeader title="Find a League" backTo="/" backLabel="Home" />
      <div className="container mx-auto max-w-2xl px-4 py-6 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="find-search">Search for a league organization</Label>
          <Input
            id="find-search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Organization, operator, venue, city or zip"
            autoFocus
          />
        </div>

        {tooShort && (
          <p className="text-sm text-muted-foreground">
            Type at least 2 letters. Know your league operator? Ask them for their link.
          </p>
        )}
        {!tooShort && isFetching && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Searching...
          </p>
        )}
        {!tooShort && !isFetching && isError && (
          <p className="text-sm text-destructive">Search isn't working right now. Please try again.</p>
        )}
        {!tooShort && !isFetching && !isError && results.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No organizations match "{query}". Try another spelling, or ask your league operator for their link.
          </p>
        )}

        <div className="space-y-2">
          {results.map((r) => (
            <Link key={r.poolId} to={`/pool/${r.poolId}`} className="block">
              <Card className="hover:border-primary/50 transition-all">
                <CardHeader className="flex flex-row items-center gap-3 py-3">
                  <MapPin className="h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <CardTitle className="text-base">{r.ownerName}</CardTitle>
                    <CardDescription>
                      {r.city}, {r.state} · Matched {r.matchedOn}
                    </CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
