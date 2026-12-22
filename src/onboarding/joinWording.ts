/**
 * @fileoverview Words shared between the team join page and the invite text
 * a captain sends. The invite tells the player which button to tap, so both
 * read from here and can't drift apart (they did: the text said "Add me"
 * while the button said "Ask to join this team", Ed 2026-12-22).
 */

/** The join page's button, and the name the invite text uses for it. */
export const ASK_TO_JOIN_LABEL = 'Ask to join this team';

/**
 * Build the player-facing invite message a captain pastes into a text/email.
 * Mirrors the real steps (emailed-code sign-in → short profile → the Ask to
 * join button → captain approves) so the player knows what to expect and
 * isn't staring at a naked URL. Names the captain so the player recognizes
 * who invited them.
 *
 * @param captainName - Inviter's name; blank falls back to "Your captain"
 * @param teamName - The team being joined
 * @param joinUrl - The team's /join link
 * @returns The ready-to-send message
 */
export function buildJoinShareMessage(captainName: string, teamName: string, joinUrl: string): string {
  // Fall back to a generic noun when the captain's name hasn't loaded yet.
  const inviter = captainName.trim() || 'Your captain';
  return (
    `${inviter} has invited you to join ${teamName}!\n\n` +
    `Tap this link to get on the roster: ${joinUrl}\n\n` +
    `You'll sign in with your email, fill out a quick profile, and tap "${ASK_TO_JOIN_LABEL}." ` +
    `Then ${inviter} can approve and you're on the team.`
  );
}
