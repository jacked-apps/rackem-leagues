/**
 * @fileoverview The sign-up groups (onboarding 3.1), from the rule: an
 * account = signed up; a placeholder with a live invite = invited (its state
 * in words); a placeholder with no invite or a cancelled one = not invited
 * yet; a waiting request = asked to join.
 */

import { describe, it, expect } from 'vitest';
import { groupTeamSignups, inviteStateWords } from './teamSignupStatus';
import type { InviteStatus } from '@/api/hooks/useInviteStatuses';

const now = new Date('2026-12-23T12:00:00Z');
const inHours = (h: number) => new Date(now.getTime() + h * 3_600_000).toISOString();
const invite = (status: InviteStatus['status'], expiresAt = inHours(6 * 24), isExpired = false): InviteStatus => ({
  memberId: 'x', status, isExpired, expiresAt, createdAt: '2026-12-20', email: 'x@example.com', token: 't',
});
const member = (id: string, first: string, account = false) => ({
  id, first_name: first, last_name: 'Lee', user_id: account ? `u-${id}` : null, email: `${id}@example.com`,
});

describe('inviteStateWords', () => {
  it('names each state in words; none for no invite, cancelled or claimed', () => {
    expect(inviteStateWords(invite('pending'), now)).toBe('Invited');
    expect(inviteStateWords(invite('pending', inHours(30)), now)).toBe('Expires in 2 days');
    expect(inviteStateWords(invite('pending', inHours(-1), true), now)).toBe('Expired');
    expect(inviteStateWords(invite('rejected'), now)).toBe('Declined');
    expect(inviteStateWords(invite('cancelled'), now)).toBeNull();
    expect(inviteStateWords(invite('claimed'), now)).toBeNull();
    expect(inviteStateWords(null, now)).toBeNull();
  });
});

describe('groupTeamSignups', () => {
  it('puts each person in exactly one group, sorted by name', () => {
    const invites: Record<string, InviteStatus> = {
      b: invite('pending'), c: invite('rejected'), d: invite('cancelled'),
    };
    const groups = groupTeamSignups(
      [member('z', 'Zed', true), member('a', 'Amy', true), member('b', 'Bo'), member('c', 'Cy'), member('d', 'Di'), member('e', 'Eve')],
      (id) => invites[id] ?? null,
      [{ request_id: 'r2', requester_name: 'Rex Ray' }, { request_id: 'r1', requester_name: 'Al Ash' }],
      now,
    );
    expect(groups.signedUp.map((p) => p.name)).toEqual(['Amy Lee', 'Zed Lee']);
    expect(groups.invited.map((p) => [p.name, p.state])).toEqual([['Bo Lee', 'Invited'], ['Cy Lee', 'Declined']]);
    expect(groups.notInvited.map((p) => p.name)).toEqual(['Di Lee', 'Eve Lee']);
    expect(groups.askedToJoin).toEqual([{ requestId: 'r1', name: 'Al Ash' }, { requestId: 'r2', name: 'Rex Ray' }]);
  });

  it("a signed-up player stays signed up even with an old invite on file", () => {
    const groups = groupTeamSignups([member('a', 'Amy', true)], () => invite('pending'), [], now);
    expect(groups.signedUp).toHaveLength(1);
    expect(groups.invited).toHaveLength(0);
  });
});
