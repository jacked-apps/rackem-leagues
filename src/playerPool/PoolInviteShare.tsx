/**
 * @fileoverview An organization's QR code (its Player Pool invite): the QR
 * first, then the ready-to-send message and the bare link (ShareLinkSection in
 * QR-first mode). Ed 2026-12-28: anyone in an organization can show its QR
 * code so a friend can scan it and join the Player Pool; no restriction for now. One block, used
 * by the LO's Player Pool card and by every player's Invite a Friend page
 * (Ed 2026-12-22: "it should be stupid easy to get into a player pool").
 *
 * The link is /pool/join/<token>, which works for open and closed pools. A
 * registered friend taps Join; a new one enters their email and the emailed
 * code on the pool page, then they're in.
 */
import { ShareLinkSection } from '@/components/invite';
import { isStaging } from '@/config/environment';

interface PoolInviteShareProps {
  /** Named in the invite message. */
  organizationName: string;
  /** The pool's join_token. */
  joinToken: string;
}

/** The pool's join link for an organization, as a message, a link and a QR code. */
export function PoolInviteShare({ organizationName, joinToken }: PoolInviteShareProps) {
  const link = poolJoinLink(joinToken);
  const message = `Want to play pool with ${organizationName}? Tap to join our Player Pool and tell us which nights you can play: ${link}`;
  return (
    <ShareLinkSection
      registrationLink={link}
      shareMessage={message}
      isStaging={isStaging}
      qrFirst
      qr={{
        kind: 'organization',
        name: organizationName,
        caption: `Anyone can scan this to join the Player Pool for ${organizationName} and say which nights they can play.`,
      }}
    />
  );
}

/** The public join link for a pool token, on this site. */
function poolJoinLink(joinToken: string): string {
  return `${window.location.origin}/pool/join/${joinToken}`;
}
