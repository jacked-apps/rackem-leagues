/**
 * @fileoverview InviteStatusBadge Component
 *
 * Displays a badge indicating the invite status for a placeholder player.
 * Shows different colors and text based on whether the invite is pending or expired.
 *
 * Used in TeamEditorModal to show captains which PPs have been invited.
 *
 * @example
 * <InviteStatusBadge status={inviteStatus} />
 */

import React from 'react';
import { Mail, Clock, UserX } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { InviteStatus } from '@/api/hooks/useInviteStatuses';
import { expiringSoonLabel } from '@/utils/inviteExpiry';

interface InviteStatusBadgeProps {
  /** The invite status object from useInviteStatuses hook */
  status: InviteStatus | null;
  /** Optional className for additional styling */
  className?: string;
}

/**
 * Badge showing invite status for placeholder players
 *
 * - Pending invite: Green "Invite Sent" badge with mail icon
 * - Pending, in its last 2 days: "Expires in 2 days" / "Expires in under a
 *   day" with a clock icon (onboarding 3.2), so the captain resends in time
 * - Expired invite: Amber "Invite Expired" badge with clock icon
 * - Declined invite (the person said "This isn't me"): "Declined" with a
 *   crossed-out person icon
 * - No invite: Returns null (no badge displayed)
 */
export const InviteStatusBadge: React.FC<InviteStatusBadgeProps> = ({
  status,
  className,
}) => {
  if (!status) {
    return null;
  }

  // Claimed invites don't need a badge (PP is now a real user)
  if (status.status === 'claimed') {
    return null;
  }

  // Cancelled invites don't need a badge
  if (status.status === 'cancelled') {
    return null;
  }

  // Declined: the person who got the invite said it isn't them.
  if (status.status === 'rejected') {
    return (
      <Badge
        variant="outline"
        className={`bg-destructive/10 text-destructive border-destructive/40 text-[10px] px-1.5 py-0 ${className || ''}`}
      >
        <UserX className="h-3 w-3" />
        Declined
      </Badge>
    );
  }

  // Expired invite
  if (status.isExpired || status.status === 'expired') {
    return (
      <Badge
        variant="outline"
        className={`bg-warning/10 text-warning border-warning/40 text-[10px] px-1.5 py-0 ${className || ''}`}
      >
        <Clock className="h-3 w-3" />
        Expired
      </Badge>
    );
  }

  // Pending, about to run out: say so in words, so the captain resends.
  const soon = expiringSoonLabel(status.expiresAt, new Date());
  if (soon) {
    return (
      <Badge
        variant="outline"
        className={`bg-warning/10 text-warning border-warning/40 text-[10px] px-1.5 py-0 ${className || ''}`}
      >
        <Clock className="h-3 w-3" />
        {soon}
      </Badge>
    );
  }

  // Pending invite
  return (
    <Badge
      variant="outline"
      className={`bg-success/10 text-success border-success/40 text-[10px] px-1.5 py-0 ${className || ''}`}
    >
      <Mail className="h-3 w-3" />
      Invited
    </Badge>
  );
};
