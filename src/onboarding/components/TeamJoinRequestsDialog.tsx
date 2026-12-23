/**
 * @fileoverview One team's join requests in a window (onboarding 2.2, Ed
 * 2026-12-22), opened from the "join requests waiting" marker on the team
 * card in My Teams. Approve / Decline work exactly as on the full list
 * (JoinRequestList, filtered to this team).
 *
 * Deliberately NOT inside Edit Team: that screen saves the whole roster as it
 * was when opened, so a player approved inside it would be removed again on
 * Save.
 */
import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { JoinRequestList } from './JoinRequestList';

interface TeamJoinRequestsDialogProps {
  /** The team whose requests to show; null = closed. */
  team: { id: string; name: string } | null;
  onClose: () => void;
}

/** A team's pending join requests, with Approve / Decline. */
export const TeamJoinRequestsDialog: React.FC<TeamJoinRequestsDialogProps> = ({ team, onClose }) => (
  <Dialog open={!!team} onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Join requests: {team?.name}</DialogTitle>
        <DialogDescription>Approve or decline each player who asked to join.</DialogDescription>
      </DialogHeader>
      {team && <JoinRequestList teamId={team.id} emptyHint="All handled. Nothing waiting." />}
    </DialogContent>
  </Dialog>
);
