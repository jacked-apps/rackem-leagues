/**
 * @fileoverview The Player Picker (Ed 2026-12-29): the one way to find a
 * player, replacing MemberCombobox / MemberSearchCombobox / PlayerCombobox.
 *
 * Built in layers, each optional:
 * - Base: a search box over the organization's Player Pool.
 * - `scopes`: pass more than one (e.g. ['pool', 'all']) to show filter chips;
 *   the first is the default. Manage Players wants chips; Edit Team doesn't.
 * - `actions`: buttons shown above the search (Edit Team passes Scan player
 *   + Placeholder). A slot, so the picker never needs to know what they do.
 *
 * It only finds and reports a pick (`onPick`); what a pick does (put on a
 * team, make staff...) belongs to the caller.
 *
 * @example
 * <PlayerPicker organizationId={orgId} onPick={(p) => addToRoster(p)} excludeIds={rosterIds} />
 */
import { useState, type ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { usePlayerSearch } from '@/api/hooks/usePlayerSearch';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { PlayerScope } from '@/api/queries/playerSearch';
import type { PartialMember } from '@/types/member';
import { ScopeChips } from './ScopeChips';
import { PlayerResults } from './PlayerResults';

interface PlayerPickerProps {
  /** The organization whose pool is searched. */
  organizationId: string | null;
  /** Called with the player tapped. */
  onPick: (player: PartialMember) => void;
  /** Where to search; more than one shows chips. Default: the pool only. */
  scopes?: PlayerScope[];
  /** People not to list (e.g. already on the roster). */
  excludeIds?: string[];
  /** Buttons above the search box (e.g. Scan player, + Placeholder). */
  actions?: ReactNode;
}

/** Search for a player and pick one. */
export function PlayerPicker({ organizationId, onPick, scopes = ['pool'], excludeIds = [], actions }: PlayerPickerProps) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<PlayerScope>(scopes[0]);
  const settledQuery = useDebouncedValue(query);
  const search = usePlayerSearch({ query: settledQuery, scope, organizationId }, scope === 'all' || !!organizationId);
  const players = (search.data ?? []).filter((p) => !excludeIds.includes(p.id));

  return (
    <div className="space-y-2">
      {actions && <div className="flex gap-2">{actions}</div>}
      <ScopeChips scopes={scopes} value={scope} onChange={setScope} />
      <Input aria-label="Search players" placeholder="Name or player number" value={query}
        onChange={(e) => setQuery(e.target.value)} />
      <PlayerResults players={players} loading={search.isFetching} failed={search.isError} onPick={onPick} />
    </div>
  );
}
