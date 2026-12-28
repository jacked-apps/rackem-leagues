/**
 * @fileoverview Captain's "Team QR code" control (Unit 7; renamed from "Invite my
 * team" 2026-12-28).
 *
 * Shows the team's QR code first (Ed 2026-12-28: "call the code the team's QR
 * code... you scan the code to request to join the team"), then the ready-to-send
 * message and the link. All three are the team's persistent /join/:token link
 * (the "address"), via ShareLinkSection in QR-first mode. Includes a "Generate new link" rotate
 * affordance for a leaked link (submitted requests are unaffected — they key on
 * team_id). The first-run "fill your roster" tip now lives once at the top of
 * the My Teams page rather than on every captain card.
 *
 * See docs/plans/2026-05-29-001-feat-onboarding-cascade-plan.md (Unit 7).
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
import { ShareLinkSection } from '@/components/invite/ShareLinkSection';
import { InfoButton } from '@/components/InfoButton';
import { InviteHelpContent } from './InviteHelpContent';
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
              Team QR code
            </Button>
          </DialogTrigger>
          <span className="absolute right-1 top-1/2 -translate-y-1/2">
            <InfoButton title="How players join your team">
              <InviteHelpContent />
            </InfoButton>
          </span>
        </div>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Team QR code</DialogTitle>
          </DialogHeader>

          {joinUrl ? (
            <ShareLinkSection
              registrationLink={joinUrl}
              qrTitle={teamName}
              qrCaption={`Players scan this to ask to join ${teamName}. You approve or decline each request.`}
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
