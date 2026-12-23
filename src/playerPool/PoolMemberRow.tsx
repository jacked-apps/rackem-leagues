/**
 * @fileoverview One person on the LO's Player Pool screen: name and label (in
 * words, never color alone), how to reach them, the LO's private note, and
 * Hide / Bring back. What a player wants (nights, games, a note) isn't here:
 * it arrived as their "I joined" message in Messages (Ed, 2026-12-09).
 *
 * Someone who asked not to be contacted has no Bring back button: only they
 * can undo that, by joining again.
 *
 * Onboarding 2.6 (Ed 2026-12-22): "Put on a team" (the row's parent owns the
 * team window) and "Message" (opens a chat with them; only for someone with
 * an account who hasn't opted out).
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSetPoolMember } from '@/api/hooks/usePlayerPool';
import { useMemberId } from '@/api/hooks';
import { createOrOpenConversation } from '@/api/mutations/conversations';
import type { PlayerPoolMember } from './types';
import { poolLabel } from './poolLabel';

interface PoolMemberRowProps {
  poolId: string;
  member: PlayerPoolMember;
  /** Opens the Put on a team window for this person. */
  onPutOnTeam: (member: { id: string; name: string }) => void;
}

/** A pool member with the LO's actions. */
export function PoolMemberRow({ poolId, member: m, onPutOnTeam }: PoolMemberRowProps) {
  const setMember = useSetPoolMember();
  const navigate = useNavigate();
  const myMemberId = useMemberId();
  const [opening, setOpening] = useState(false);
  const canMessage = m.has_account && !m.opted_out && !!myMemberId && myMemberId !== m.member_id;

  const message = async () => {
    setOpening(true);
    try {
      const { conversationId } = await createOrOpenConversation({ userId1: myMemberId!, userId2: m.member_id });
      navigate(`/messages/${conversationId}`);
    } catch {
      toast.error('Could not open a chat. Please try again.');
    } finally {
      setOpening(false);
    }
  };
  const [note, setNote] = useState(m.owner_note ?? '');
  const label = poolLabel(m);
  const name = `${m.first_name} ${m.last_name}${m.nickname ? ` ("${m.nickname}")` : ''}`;
  const noteChanged = note.trim() !== (m.owner_note ?? '');

  const save = (change: { hidden?: boolean; ownerNote?: string }, done: string) =>
    setMember.mutate(
      { poolId, memberId: m.member_id, ...change },
      {
        // A refusal (e.g. no longer staff) comes back as ok:false, not an error.
        onSuccess: (r) => (r.ok ? toast.success(done) : toast.error('Could not save. Please try again.')),
        onError: () => toast.error('Could not save. Please try again.'),
      },
    );

  return (
    <li className="space-y-1 border-b py-3 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <span className="font-medium">{name}</span>
        <span className="text-muted-foreground">{label.text}</span>
      </div>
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
        <Button variant="outline" onClick={() => onPutOnTeam({ id: m.member_id, name: `${m.first_name} ${m.last_name}` })}>
          Put on a team
        </Button>
        {canMessage && (
          <Button variant="outline" isLoading={opening} loadingText="Opening…" onClick={message}>
            Message
          </Button>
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
