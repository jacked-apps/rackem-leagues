/**
 * @fileoverview The words on the invite landing page (Ed 2026-12-23): the
 * whole invite in sentences, built only from what the invite has.
 *
 * "Ed Poplet invited you to join Mikey's Mayhem out of Sharkey's in
 * Tulsa, OK. It's for Spring 2027 in Tulsa Pool League."
 * "Please confirm you are Dennis "Dee" Wable and want to join this team. You
 * can fix any spelling in your name next."
 */
import type { InviteSummary } from '@/api/queries/inviteDetails';

/**
 * The invite in one or two sentences. Missing pieces are left out, never
 * shown as blanks.
 *
 * @param d - The invite
 */
export function inviteSentence(d: InviteSummary): string {
  if (!d.teamName) {
    return `${d.captainName ?? 'Your league operator'} invited you to play with ${d.organizationName ?? 'their league'} on Rack'em Leagues.`;
  }
  const where = [d.venueCity, d.venueState].filter(Boolean).join(', ');
  const outOf = d.venueName ? ` out of ${d.venueName}${where ? ` in ${where}` : ''}` : '';
  const forWhat = d.seasonName
    ? ` It's for ${d.seasonName}${d.organizationName ? ` in ${d.organizationName}` : ''}.`
    : '';
  return `${d.captainName ?? 'Your captain'} invited you to join ${d.teamName}${outOf}.${forWhat}`;
}

/**
 * "Please confirm you are …" with the nickname, when there is one.
 *
 * @param d - The invite
 */
export function confirmSentence(d: InviteSummary): string {
  const name = [d.firstName, d.nickname ? `"${d.nickname}"` : null, d.lastName].filter(Boolean).join(' ');
  const what = d.teamName ? 'want to join this team' : `want to join ${d.organizationName ?? 'them'}`;
  return `Please confirm you are ${name} and ${what}. You can fix any spelling in your name next.`;
}
