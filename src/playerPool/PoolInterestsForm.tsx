/**
 * @fileoverview "What are you interested in?" (Ed, 2026-12-08). Shown right
 * after a player joins a Player Pool (they are already on the league
 * operator's list) and again for "Change my answers". Every answer is optional:
 *
 *   - the organization's running leagues (tick any)
 *   - OR days and games, each with "Any" (MultiPickWithAny)
 *   - what they're looking for, and a note to the league operator
 *
 * The button says `emptyLabel` ("Just tell them I'm here") until something is
 * picked or typed, then `filledLabel` ("Send"), so a player who has nothing to
 * add knows pressing it is fine.
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { MultiPickWithAny } from '@/components/MultiPickWithAny';
import type { GameType, LookingFor, PoolLeague, PublicPlayerPool, Weekday } from './types';
import { GAMES, LOOKING_FOR, WEEKDAYS, leagueLabel } from './poolText';

export interface PoolAnswers {
  leagueIds: string[];
  nights: Weekday[];
  games: GameType[];
  lookingFor: LookingFor | null;
  note: string;
}

interface PoolInterestsFormProps {
  /** Organization name, for the privacy line. */
  ownerName: string;
  leagues: PoolLeague[];
  /** Saved answers, when changing them. */
  initial?: PublicPlayerPool['me'];
  /** Button text while nothing is picked or typed. */
  emptyLabel: string;
  /** Button text once anything is. */
  filledLabel: string;
  submitting: boolean;
  onSubmit: (answers: PoolAnswers) => void;
}

/** Leagues, or days + games, plus looking for and a note. */
export function PoolInterestsForm({ ownerName, leagues, initial, emptyLabel, filledLabel, submitting, onSubmit }: PoolInterestsFormProps) {
  const [leagueIds, setLeagueIds] = useState<string[]>(initial?.league_ids ?? []);
  const [nights, setNights] = useState<Weekday[]>(initial?.nights ?? []);
  const [games, setGames] = useState<GameType[]>(initial?.games ?? []);
  const [lookingFor, setLookingFor] = useState<LookingFor | null>(initial?.looking_for ?? null);
  const [note, setNote] = useState(initial?.player_note ?? '');

  const empty = !leagueIds.length && !nights.length && !games.length && !lookingFor && !note.trim();
  const toggleLeague = (id: string) =>
    setLeagueIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ leagueIds, nights, games, lookingFor, note: note.trim() });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {leagues.length > 0 && (
        <div className="space-y-2">
          <Label>Leagues running now</Label>
          {leagues.map((l) => (
            <div key={l.id} className="flex items-center gap-2">
              <Checkbox id={`league-${l.id}`} checked={leagueIds.includes(l.id)} onCheckedChange={() => toggleLeague(l.id)} />
              <Label htmlFor={`league-${l.id}`} className="font-normal">{leagueLabel(l)}</Label>
            </div>
          ))}
        </div>
      )}
      {leagues.length > 0 && <p className="text-sm text-muted-foreground">Or, any of these:</p>}
      <MultiPickWithAny label="Days" options={WEEKDAYS} value={nights} onChange={setNights} />
      <MultiPickWithAny label="Games" options={GAMES} value={games} onChange={setGames} />
      <div className="space-y-2">
        <Label>What are you looking for?</Label>
        <RadioGroup value={lookingFor ?? ''} onValueChange={(v) => setLookingFor(v as LookingFor)}>
          {LOOKING_FOR.map((l) => (
            <div key={l.value} className="flex items-center gap-2">
              <RadioGroupItem value={l.value} id={`looking-${l.value}`} />
              <Label htmlFor={`looking-${l.value}`} className="font-normal">{l.label}</Label>
            </div>
          ))}
        </RadioGroup>
      </div>
      <div className="space-y-2">
        <Label htmlFor="pool-note">Note to the league operator</Label>
        <Textarea id="pool-note" value={note} onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. bringing my wife, we'd like the same team" />
      </div>
      <p className="text-sm text-muted-foreground">
        {ownerName}'s league operators see your name, phone and email so they can reach you.
      </p>
      <Button type="submit" isLoading={submitting} loadingText="Sending..." disabled={submitting}>
        {empty ? emptyLabel : filledLabel}
      </Button>
    </form>
  );
}
