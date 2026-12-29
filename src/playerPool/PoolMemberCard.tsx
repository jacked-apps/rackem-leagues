/**
 * @fileoverview What someone who already belongs to an organization sees on
 * its page (Ed 2026-12-28): they play on one of its teams or run it, so the
 * page knows them. No "Add me to the pool" (team players are in it
 * automatically); just that they're part of it, and its QR code and link to
 * bring friends into the Player Pool.
 */
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PoolInviteShare } from './PoolInviteShare';
import { LeavePoolButton } from './LeavePoolButton';
import { showLeaveOption } from './leaveGate';
import type { PoolCurrentTeam } from './types';

interface PoolMemberCardProps {
  ownerName: string;
  /** Staff see "you run it" wording instead of "you play here". */
  isStaff: boolean;
  /** The pool's join token, for the friends' QR code and link. */
  shareToken: string | null;
  /** Their current teams there (the leave confirm names them). */
  currentTeams: PoolCurrentTeam[];
  leaving: boolean;
  onLeave: () => void;
}

/** "You're part of X" plus the invite-your-friends QR code and link. */
export function PoolMemberCard({ ownerName, isStaff, shareToken, currentTeams, leaving, onLeave }: PoolMemberCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>You're part of {ownerName}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {isStaff
            ? `You help run ${ownerName}.`
            : `You play here, so you're in the ${ownerName} Player Pool already.`}{' '}
          Know someone who wants to play? Have them scan this code, or send them the link.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {shareToken && <PoolInviteShare organizationName={ownerName} joinToken={shareToken} />}
        {showLeaveOption(currentTeams) && (
          <div className="border-t pt-3">
            <LeavePoolButton ownerName={ownerName} currentTeams={currentTeams} leaving={leaving} onLeave={onLeave} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
