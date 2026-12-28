/**
 * @fileoverview The captain's "Invite request system" (Ed 2026-12-28; was
 * "Invite my team", then "Team QR code").
 *
 * Every way a captain invites hands out the team's one link (/join/:token);
 * a player who opens it asks to join and the captain adds or declines. That
 * whole loop is the system, hence the name. The options themselves are in
 * TeamInviteOptions; the help ("How to build your team") is InviteHelpContent;
 * the full list for us is docs/guides/invite-request-system.md.
 *
 * Also offers "Generate new link" for a link shared with the wrong people
 * (requests already sent are unaffected: they key on team_id).
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { InfoButton } from '@/components/InfoButton';
import { InviteHelpContent } from './InviteHelpContent';
import { TeamInviteOptions } from './TeamInviteOptions';
import {
  useTeamJoinToken,
  useRotateTeamJoinToken,
} from '@/api/hooks/useTeamJoinDistribution';
import { useMemberFirstName } from '@/api/hooks/useCurrentMember';
import { buildJoinShareMessage } from './joinWording';

interface InviteMyTeamButtonProps {
  teamId: string;
  teamName: string;
}

export const InviteMyTeamButton: React.FC<InviteMyTeamButtonProps> = ({
  teamId,
  teamName,
}) => {
  const { data: token } = useTeamJoinToken(teamId);
  const rotate = useRotateTeamJoinToken(teamId);
  // The captain sharing the link is the current user — name them in the message.
  const captainName = useMemberFirstName();
  const [confirmRotate, setConfirmRotate] = useState(false);

  const joinUrl = token ? `${window.location.origin}/join/${token}` : '';

  return (
      <Dialog>
        {/* Full-width trigger so it lines up with the sibling buttons in the
            team card's action grid; the help (?) is tucked into the corner so
            it stays available without shrinking the button. */}
        <div className="relative">
          <DialogTrigger asChild>
            <Button variant="outline" loadingText="none" className="w-full">
              Invite request system
            </Button>
          </DialogTrigger>
          <span className="absolute right-1 top-1/2 -translate-y-1/2">
            <InfoButton title="How to build your team">
              <InviteHelpContent />
            </InfoButton>
          </span>
        </div>
        <DialogContent>
          <DialogHeader>
            <div className="flex items-center gap-1">
              <DialogTitle>Invite request system</DialogTitle>
              <InfoButton title="How to build your team">
                <InviteHelpContent />
              </InfoButton>
            </div>
          </DialogHeader>

          {joinUrl ? (
            <TeamInviteOptions
              teamName={teamName}
              joinUrl={joinUrl}
              shareMessage={buildJoinShareMessage(captainName, teamName, joinUrl)}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Preparing your link…</p>
          )}

          <div className="border-t pt-3">
            {confirmRotate ? (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Generate a new link? The current link will stop working — only do
                  this if it was shared with the wrong people.
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    loadingText="Generating…"
                    isLoading={rotate.isPending}
                    disabled={rotate.isPending}
                    onClick={() => rotate.mutate(undefined, { onSettled: () => setConfirmRotate(false) })}
                  >
                    Generate new link
                  </Button>
                  <Button variant="ghost" loadingText="none" onClick={() => setConfirmRotate(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="link" loadingText="none" className="px-0" onClick={() => setConfirmRotate(true)}>
                Link shared with the wrong people? Generate a new one
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
  );
};
