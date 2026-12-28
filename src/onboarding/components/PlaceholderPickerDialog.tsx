/**
 * @fileoverview "Which placeholder is this?" pop-up for a join request.
 *
 * Captains (and operators approving for a team): someone asked to join a team
 * that has placeholders. The request card asks "has Jordan Quick played as one
 * of your placeholders?"; "Yes, pick who" opens this. It loads the team's
 * placeholders (a spinner while it does), best match first, then names close
 * to the requester's ("similar name"), then the rest. Tapping one hands it back
 * to the card, which confirms before connecting.
 *
 * Only placeholders are listed (Ed 2026-12-28): players already on the team
 * aren't a choice here, so they're left out to keep it short.
 */
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useTeamRosterForApprover } from '@/api/hooks/useTeamRosterForApprover';
import type { ApproverJoinRequest, TeamRosterMember } from '@/api/queries/teamJoin';
import { isSimilarName, MATCH_REASON } from '../placeholderMatch';

interface PlaceholderPickerDialogProps {
  req: ApproverJoinRequest;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The placeholder the approver tapped. */
  onPick: (spot: TeamRosterMember) => void;
}

/** Small text tag beside a name (words, not colour, carry the meaning). */
const Tag = ({ children }: { children: React.ReactNode }) => (
  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{children}</span>
);

export function PlaceholderPickerDialog({ req, open, onOpenChange, onPick }: PlaceholderPickerDialogProps) {
  // Loads only while the pop-up is open.
  const { data: roster, isLoading, isError } = useTeamRosterForApprover(open ? req.team_id : undefined);

  const spots = (roster ?? []).filter((m) => m.claimable);
  const isBest = (m: TeamRosterMember) => m.member_id === req.suggested_member_id;
  const isClose = (m: TeamRosterMember) => isSimilarName(req.requester_name, m.display_name);
  // Best match, then similar names, then the captain spot, then the rest by name.
  const rank = (m: TeamRosterMember) => (isBest(m) ? 0 : isClose(m) ? 1 : m.is_captain ? 2 : 3);
  const ordered = [...spots].sort((a, b) => rank(a) - rank(b) || a.display_name.localeCompare(b.display_name));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Which placeholder is {req.requester_name}?</DialogTitle>
          <DialogDescription>
            Tap the spot they&apos;ve been playing as. Their spot and any stats move to their account.
          </DialogDescription>
        </DialogHeader>

        {isLoading && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading your placeholders…
          </p>
        )}
        {isError && (
          <p className="text-sm text-muted-foreground">
            Couldn&apos;t load your placeholders. Close this and try again, or add them as new.
          </p>
        )}
        {!isLoading && roster && ordered.length === 0 && (
          <p className="text-sm text-muted-foreground">This team has no placeholders left.</p>
        )}

        <div className="max-h-[60vh] space-y-2 overflow-y-auto">
          {ordered.map((m) => (
            <Button
              key={m.member_id}
              variant="outline"
              loadingText="none"
              className="h-auto w-full justify-between py-2"
              onClick={() => onPick(m)}
            >
              <span className="text-left">{m.display_name}</span>
              <span className="flex flex-wrap justify-end gap-1">
                {isBest(m) && (
                  <Tag>Best match{req.suggested_reason ? `: ${MATCH_REASON[req.suggested_reason]}` : ''}</Tag>
                )}
                {!isBest(m) && isClose(m) && <Tag>similar name</Tag>}
                {m.is_captain && <Tag>captain spot</Tag>}
                {m.has_stats && <Tag>has record</Tag>}
              </span>
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
