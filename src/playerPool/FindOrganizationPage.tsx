/**
 * @fileoverview Find a League (`/find`), the Player Pool search page (U3).
 *
 * Public: anyone can search, signed in or not. One box, type anything: the
 * organization's name, the league operator's name, a venue, a city or a zip.
 * Each result says what matched, so a hit on a venue name isn't confusing.
 * Tapping a result opens the organization's page (`/pool/:poolId`, U4), where
 * the player joins its Player Pool. Only OPEN pools are searchable.
 *
 * Before anything is typed, the busiest open organizations are listed
 * (TopOrganizations) so there is somewhere to start.
 *
 * GATED: the route and the Home card exist only outside production
 * (docs/list/2026-12-01-gated-player-pool.md).
 */

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/PageHeader';
import { usePlayerPoolSearch } from '@/api/hooks/usePlayerPool';
import { PoolResultCard } from './PoolResultCard';
import { TopOrganizations } from './TopOrganizations';

/** Wait this long after the last keystroke before searching. */
const DEBOUNCE_MS = 300;

/** The search page. */
export function FindOrganizationPage() {
  // The search lives in the address (?q=) so Back from an organization
  // returns here with the text still in the box.
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const [query, setQuery] = useState(text.trim());

  // Search after typing pauses, not on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => {
      const q = text.trim();
      setQuery(q);
      setParams(q ? { q } : {}, { replace: true });
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [text, setParams]);

  const { data: results = [], isFetching, isError } = usePlayerPoolSearch(query);
  const tooShort = query.length < 2;
  const here = query ? `/find?q=${encodeURIComponent(query)}` : '/find';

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
            Type at least 2 letters, or pick one below. Know your league operator? Ask them for their link.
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

        {tooShort ? (
          <TopOrganizations backTo={here} />
        ) : (
          <div className="space-y-2">
            {results.map((r) => {
              // matchedOn is "<Field>: <value>"; only the value gets marked.
              const cut = r.matchedOn.indexOf(': ');
              const label = cut < 0 ? '' : r.matchedOn.slice(0, cut + 2);
              const value = cut < 0 ? r.matchedOn : r.matchedOn.slice(cut + 2);
              return (
                <PoolResultCard key={r.poolId} poolId={r.poolId} ownerName={r.ownerName} backTo={here} query={query}
                  detail={`${r.city}, ${r.state} · Matched ${label}`} matchedValue={value} />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
