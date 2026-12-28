/**
 * @fileoverview One join request on the approve surface (captains for their
 * team; operators for every team).
 *
 * Compact on purpose (Ed 2026-12-28: the old fold-open card was large and slow
 * to open). Everything needed to decide is on the card; nothing loads first.
 *
 *   "Jordan Quick asked to join The Break Room" + the league.
 *
 *   No open spot on the team (no placeholders, captain registered):
 *     [Add to team] [Decline]
 *
 *   Open spots (placeholders, or a captain spot still held by a placeholder):
 *     "Has Jordan Quick played as one of your placeholders?"
 *     "Looks like Jordan Q. (same name)" when the database found a best match.
 *     [Yes, pick who] → PlaceholderPickerDialog (placeholders only, best match
 *                        and similar names first) → confirm → connect.
 *     [No, add as new] → confirm, because skipping an open spot can make a
 *                        duplicate (the "footgun guard"). The guard keys off the
 *                        feed's flags, so it holds even if the roster can't load.
 *     [Decline] → confirm.
 *
 * Connecting links the real account into that placeholder so its spot and stats
 * carry over; it's confirmed first because a merge can't be casually undone.
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import type {
  ApproverJoinRequest,
  TeamRosterMember,
} from '@/api/queries/teamJoin';
import { PlaceholderPickerDialog } from './PlaceholderPickerDialog';
import { MATCH_REASON } from '../placeholderMatch';

interface JoinRequestCardProps {
  req: ApproverJoinRequest;
  /** True while this card's request is mid-approve (disables its controls). */
  busy: boolean;
  /** Fires the decision. claimedMemberId is the placeholder to merge into. */
  onApprove: (
    req: ApproverJoinRequest,
    action: 'add' | 'replace' | 'decline',
    claimedMemberId?: string | null,
  ) => void;
}

export const JoinRequestCard: React.FC<JoinRequestCardProps> = ({
  req,
  busy,
  onApprove,
}) => {
  // Any open spot this person might fill? From the FEED, so the guard holds even
  // if the roster can't load: an open placeholder OR a still-placeholder captain.
  const hasConnectTarget = req.has_open_placeholders || req.captain_is_placeholder;

  const [picking, setPicking] = useState(false);
  // Confirm state: a placeholder we're about to merge into, the guarded plain-add,
  // and the decline.
  const [confirmMerge, setConfirmMerge] = useState<TeamRosterMember | null>(null);
  const [confirmAdd, setConfirmAdd] = useState(false);
  const [confirmDecline, setConfirmDecline] = useState(false);

  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <div>
          <p>
            <span className="font-semibold">{req.requester_name}</span> asked to join {req.team_name}
          </p>
          {req.league_name && <p className="text-sm text-muted-foreground">{req.league_name}</p>}
          {req.captain_is_placeholder && (
            <span className="mt-1 inline-block rounded-full bg-highlight/15 px-2 py-0.5 text-xs font-medium text-highlight">
              Captain spot still open
            </span>
          )}
        </div>

        {hasConnectTarget && (
          <div className="text-sm">
            <p>Has {req.requester_name} played as one of your placeholders?</p>
            {req.suggested_name && (
              <p className="text-muted-foreground">
                Looks like <span className="font-medium text-foreground">{req.suggested_name}</span>
                {req.suggested_reason ? ` (${MATCH_REASON[req.suggested_reason]})` : ''}.
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {hasConnectTarget ? (
            <>
              <Button size="sm" loadingText="none" disabled={busy} onClick={() => setPicking(true)}>
                Yes, pick who
              </Button>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirmAdd(true)}>
                No, add as new
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              loadingText="Adding…"
              isLoading={busy}
              disabled={busy}
              onClick={() => onApprove(req, 'add')}
            >
              Add to team
            </Button>
          )}
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirmDecline(true)}>
            Decline
          </Button>
        </div>
      </CardContent>

      <PlaceholderPickerDialog
        req={req}
        open={picking}
        onOpenChange={setPicking}
        onPick={(spot) => {
          setPicking(false);
          setConfirmMerge(spot);
        }}
      />

      {/* Tap-a-name confirm — guards against a mis-tap on the connect list. Copy
          splits on whether the placeholder carries a match record:
          - has a record → it's a real merge (stats move over); ask "same person?"
            and note an operator can unmerge it if it's wrong.
          - no record → nothing to transfer, so it's just adding them to that
            spot — plain "add" language, no merge talk.
          The captain spot is called out so seating a captain is unmistakable. */}
      <AlertDialog open={!!confirmMerge} onOpenChange={(o) => !o && setConfirmMerge(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmMerge?.has_stats
                ? 'Are these the same person?'
                : confirmMerge?.is_captain
                  ? 'Make them the captain?'
                  : 'Add them to the team?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmMerge &&
                (confirmMerge.has_stats
                  ? `Connect ${req.requester_name} to ${confirmMerge.display_name} (has a match record)${confirmMerge.is_captain ? ', the captain spot' : ''}. Their spot and stats move over to ${req.requester_name}. An operator can unmerge it later if it's wrong.`
                  : confirmMerge.is_captain
                    ? `Connect ${req.requester_name} to the captain spot (${confirmMerge.display_name}). They become the team's registered captain.`
                    : `Add ${req.requester_name} to ${req.team_name} as ${confirmMerge.display_name}.`)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                confirmMerge && onApprove(req, 'replace', confirmMerge.member_id)
              }
            >
              {confirmMerge?.has_stats
                ? 'Yes, same person'
                : confirmMerge?.is_captain
                  ? 'Make captain'
                  : 'Add to team'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Guarded plain-add confirm — the footgun stop. Only reached when the team
          has an open spot this person might fill, so spell out the consequence. */}
      <AlertDialog open={confirmAdd} onOpenChange={setConfirmAdd}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Add {req.requester_name} as a new player?</AlertDialogTitle>
            <AlertDialogDescription>
              {req.requester_name} won&apos;t be connected to any open spot on{' '}
              {req.team_name}
              {req.captain_is_placeholder
                ? ', and the captain spot will stay unfilled'
                : ''}
              .{' '}
              {req.suggested_name
                ? `${req.suggested_name} will stay on the team as a separate player, so this may make a duplicate. `
                : ''}
              Add them as a brand-new player instead?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => onApprove(req, 'add')}>
              Add as new
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Decline confirm. */}
      <AlertDialog open={confirmDecline} onOpenChange={setConfirmDecline}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Decline this request?</AlertDialogTitle>
            <AlertDialogDescription>
              {req.requester_name} won&apos;t be added to {req.team_name}. They can ask
              again later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => onApprove(req, 'decline')}>
              Decline
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};
