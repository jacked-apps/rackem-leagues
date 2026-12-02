/**
 * @fileoverview One person on the LO's Player Pool screen: name and label (in
 * words, never color alone), what they asked for, how to reach them, the LO's
 * private note, and Hide / Bring back.
 *
 * Someone who asked not to be contacted has no Bring back button: only they
 * can undo that, by joining again.
 */

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSetPoolMember } from '@/api/hooks/usePlayerPool';
import type { PlayerPoolMember } from './types';
import { poolLabel } from './poolLabel';
import { lookingForLabel, nightsLabel } from './poolText';

interface PoolMemberRowProps {
  poolId: string;
  member: PlayerPoolMember;
}

/** A pool member with the LO's actions. */
export function PoolMemberRow({ poolId, member: m }: PoolMemberRowProps) {
  const setMember = useSetPoolMember();
  const [note, setNote] = useState(m.owner_note ?? '');
  const label = poolLabel(m);
  const name = `${m.first_name} ${m.last_name}${m.nickname ? ` ("${m.nickname}")` : ''}`;
  const noteChanged = note.trim() !== (m.owner_note ?? '');

  const save = (change: { hidden?: boolean; ownerNote?: string }, done: string) =>
    setMember.mutate(
      { poolId, memberId: m.member_id, ...change },
      { onSuccess: () => toast.success(done), onError: () => toast.error('Could not save. Please try again.') },
    );

  return (
    <li className="space-y-1 border-b py-3 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <span className="font-medium">{name}</span>
        <span className="text-muted-foreground">{label.text}</span>
      </div>
      {m.nights.length > 0 && (
        <p>Nights: {nightsLabel(m.nights)}{m.looking_for && ` · ${lookingForLabel(m.looking_for)}`}</p>
      )}
      {m.player_note && <p>Their note: {m.player_note}</p>}
      {m.last_played && <p className="text-muted-foreground">Last played: {m.last_played.season_name}</p>}
      {!m.opted_out && (
        <p className="flex flex-wrap gap-x-3">
          {m.phone && <a className="underline" href={`tel:${m.phone}`}>{m.phone}</a>}
          {m.email && <a className="underline" href={`mailto:${m.email}`}>{m.email}</a>}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-1">
        <div className="min-w-0 flex-1">
          <Label htmlFor={`note-${m.member_id}`} className="sr-only">Private note about {m.first_name}</Label>
          <Input id={`note-${m.member_id}`} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="Private note (only you and your staff see it)" />
        </div>
        {noteChanged && (
          <Button variant="outline" onClick={() => save({ ownerNote: note.trim() }, 'Note saved.')}>Save note</Button>
        )}
        {!m.opted_out && (
          <Button variant="ghost" onClick={() => save({ hidden: !m.hidden }, m.hidden ? `${m.first_name} is back in the list.` : `${m.first_name} is hidden.`)}>
            {m.hidden ? 'Bring back' : 'Hide'}
          </Button>
        )}
      </div>
    </li>
  );
}
