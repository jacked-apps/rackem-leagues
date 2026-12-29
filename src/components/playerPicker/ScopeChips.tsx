/**
 * @fileoverview The Player Picker's filter chips: one per scope the caller
 * allows. One scope is no choice, so then there's no row at all.
 */
import { FilterChip } from '@/components/ui/filter-chip';
import type { PlayerScope } from '@/api/queries/playerSearch';
import { SCOPE_LABELS } from './scopeLabels';

interface ScopeChipsProps {
  /** The scopes to offer, in order. */
  scopes: PlayerScope[];
  value: PlayerScope;
  onChange: (scope: PlayerScope) => void;
}

/** Filter chips for where the picker searches. */
export function ScopeChips({ scopes, value, onChange }: ScopeChipsProps) {
  if (scopes.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label="Search in">
      {scopes.map((s) => (
        <FilterChip key={s} active={s === value} onClick={() => onChange(s)}>
          {SCOPE_LABELS[s]}
        </FilterChip>
      ))}
    </div>
  );
}
