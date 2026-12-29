/**
 * @fileoverview The Player Picker's result list and its states: searching,
 * couldn't search, nobody found, or the players.
 */
import type { PartialMember } from '@/types/member';
import { PlayerResultRow } from './PlayerResultRow';

interface PlayerResultsProps {
  players: PartialMember[];
  loading: boolean;
  failed: boolean;
  onPick: (player: PartialMember) => void;
}

/** Results, or a one-line state when there are none to show. */
export function PlayerResults({ players, loading, failed, onPick }: PlayerResultsProps) {
  const note = (text: string) => <p className="px-2 py-3 text-sm text-muted-foreground">{text}</p>;
  if (failed) return note("Couldn't search right now. Please try again.");
  if (loading && players.length === 0) return note('Searching...');
  if (players.length === 0) return note('Nobody found.');
  return (
    <ul className="max-h-72 overflow-y-auto">
      {players.map((p) => (
        <li key={p.id}><PlayerResultRow player={p} onPick={onPick} /></li>
      ))}
    </ul>
  );
}
