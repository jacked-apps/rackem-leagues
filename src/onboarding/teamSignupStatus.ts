/**
 * @fileoverview One sign-up status view per team (onboarding 3.1, Ed
 * 2026-12-22): email invites and join requests were two systems that didn't
 * know about each other, so a captain couldn't see in one place who's in,
 * who was invited, who still needs inviting and who asked to join.
 *
 * This groups a team's roster plus its waiting join requests:
 *  - signedUp:    on the roster with their own account
 *  - invited:     a placeholder whose latest invite went out (with words for
 *                 its state: Invited / Expires in 2 days / Expired / Declined)
 *  - notInvited:  a placeholder with no live invite (none, or cancelled)
 *  - askedToJoin: someone who asked through the team link, waiting for approval
 */
import type { InviteStatus } from '@/api/hooks/useInviteStatuses';
import { expiringSoonLabel } from '@/utils/inviteExpiry';

/** The member fields the grouping needs. */
export interface SignupMember {
  id: string;
  first_name: string;
  last_name: string;
  user_id: string | null;
  email: string | null;
}

/** One person in the view. */
export interface SignupPerson {
  memberId: string;
  name: string;
  email: string | null;
  /** For invited people: their invite's state in words. */
  state?: string;
}

export interface TeamSignupGroups {
  signedUp: SignupPerson[];
  invited: SignupPerson[];
  notInvited: SignupPerson[];
  askedToJoin: { requestId: string; name: string }[];
}

/**
 * The words for an invite that went out, or null when there's no live one.
 *
 * @param invite - The member's latest invite, or null
 * @param now - The current time
 */
export function inviteStateWords(invite: InviteStatus | null, now: Date): string | null {
  if (!invite || invite.status === 'cancelled' || invite.status === 'claimed') return null;
  if (invite.status === 'rejected') return 'Declined';
  if (invite.isExpired || invite.status === 'expired') return 'Expired';
  return expiringSoonLabel(invite.expiresAt, now) ?? 'Invited';
}

/**
 * Group a team's roster and waiting requests for the sign-up view.
 *
 * @param members - The roster's members
 * @param inviteOf - The latest invite for a member (null if none)
 * @param requests - Waiting join requests for THIS team
 * @param now - The current time
 * @returns Each group sorted by name
 */
export function groupTeamSignups(
  members: SignupMember[],
  inviteOf: (memberId: string) => InviteStatus | null,
  requests: { request_id: string; requester_name: string }[],
  now: Date,
): TeamSignupGroups {
  const groups: TeamSignupGroups = { signedUp: [], invited: [], notInvited: [], askedToJoin: [] };
  for (const m of members) {
    const person: SignupPerson = { memberId: m.id, name: `${m.first_name} ${m.last_name}`, email: m.email };
    if (m.user_id) {
      groups.signedUp.push(person);
      continue;
    }
    const state = inviteStateWords(inviteOf(m.id), now);
    if (state) groups.invited.push({ ...person, state });
    else groups.notInvited.push(person);
  }
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
  groups.signedUp.sort(byName);
  groups.invited.sort(byName);
  groups.notInvited.sort(byName);
  groups.askedToJoin = requests.map((r) => ({ requestId: r.request_id, name: r.requester_name })).sort(byName);
  return groups;
}
