/**
 * @fileoverview The "Add me to the pool" form: which nights you can play, what
 * you're looking for, and an optional note to the league operator. Also used
 * to change answers later (pre-filled from `initial`).
 *
 * Selected nights show a check mark and say "selected" to screen readers, so a
 * choice never depends on color alone (Ed is colorblind).
 */

import { useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import type { LookingFor, Weekday } from './types';
import { LOOKING_FOR, WEEKDAYS } from './poolText';

export interface PoolAnswers {
  nights: Weekday[];
  lookingFor: LookingFor;
  note: string;
}

interface PoolJoinFormProps {
  /** Organization name, for the privacy line. */
  ownerName: string;
  /** Existing answers when changing them. */
  initial?: { nights: Weekday[]; looking_for: LookingFor | null; player_note: string | null } | null;
  submitLabel: string;
  submitting: boolean;
  onSubmit: (answers: PoolAnswers) => void;
}

/** Nights + looking for + note. Needs at least one night and a choice. */
export function PoolJoinForm({ ownerName, initial, submitLabel, submitting, onSubmit }: PoolJoinFormProps) {
  const [nights, setNights] = useState<Weekday[]>(initial?.nights ?? []);
  const [lookingFor, setLookingFor] = useState<LookingFor | ''>(initial?.looking_for ?? '');
  const [note, setNote] = useState(initial?.player_note ?? '');
  const [error, setError] = useState('');

  const toggle = (day: Weekday) =>
    setNights((n) => (n.includes(day) ? n.filter((d) => d !== day) : [...n, day]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nights.length === 0) return setError('Pick at least one night you can play.');
    if (!lookingFor) return setError('Choose what you are looking for.');
    setError('');
    onSubmit({ nights, lookingFor, note: note.trim() });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-2">
        <Label>Which nights can you play?</Label>
        <div className="flex flex-wrap gap-1">
          {WEEKDAYS.map((d) => {
            const on = nights.includes(d.value);
            return (
              <Button key={d.value} type="button" size="sm" variant={on ? 'default' : 'outline'} loadingText="none"
                aria-pressed={on} onClick={() => toggle(d.value)}>
                {on && <Check className="h-4 w-4" />}
                {d.label}
              </Button>
            );
          })}
        </div>
      </div>
      <div className="space-y-2">
        <Label>What are you looking for?</Label>
        <RadioGroup value={lookingFor} onValueChange={(v) => setLookingFor(v as LookingFor)}>
          {LOOKING_FOR.map((l) => (
            <div key={l.value} className="flex items-center gap-2">
              <RadioGroupItem value={l.value} id={`looking-${l.value}`} />
              <Label htmlFor={`looking-${l.value}`} className="font-normal">{l.label}</Label>
            </div>
          ))}
        </RadioGroup>
      </div>
      <div className="space-y-2">
        <Label htmlFor="pool-note">Anything the league operator should know? (optional)</Label>
        <Textarea id="pool-note" value={note} onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. bringing my wife, we'd like the same team" />
      </div>
      <p className="text-sm text-muted-foreground">
        {ownerName}'s league operators will see your name, phone and email so they can reach you.
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" isLoading={submitting} loadingText="Saving..." disabled={submitting}>
        {submitLabel}
      </Button>
    </form>
  );
}
