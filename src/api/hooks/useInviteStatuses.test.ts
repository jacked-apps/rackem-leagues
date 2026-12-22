/**
 * @fileoverview latestInviteStatusByMember: each member's newest invite, and
 * "expired" only for a pending invite past its date. A declined invite must
 * stay declined (it used to show as "Invited", Ed 2026-12-22).
 */

import { describe, it, expect, vi } from 'vitest';

vi.mock('@/supabaseClient', () => ({ supabase: {} }));

import { latestInviteStatusByMember } from './useInviteStatuses';

const NOW = new Date('2026-12-22T12:00:00Z');
const row = (member_id: string, status: string, expires_at: string, created_at = '2026-12-10T00:00:00Z') => ({
  member_id, status, expires_at, created_at, email: `${member_id}@example.com`, token: `tok-${member_id}`,
});

describe('latestInviteStatusByMember', () => {
  it('keeps a declined invite declined, even past its date', () => {
    const m = latestInviteStatusByMember([row('a', 'rejected', '2026-12-01T00:00:00Z')], NOW);
    expect(m.get('a')).toMatchObject({ status: 'rejected', isExpired: false });
  });

  it('a pending invite past its date is expired; one still in date is not', () => {
    const m = latestInviteStatusByMember(
      [row('old', 'pending', '2026-12-20T00:00:00Z'), row('fresh', 'pending', '2026-12-29T00:00:00Z')],
      NOW,
    );
    expect(m.get('old')?.isExpired).toBe(true);
    expect(m.get('fresh')?.isExpired).toBe(false);
  });

  it("uses each member's newest invite (rows come newest first)", () => {
    const m = latestInviteStatusByMember(
      [row('a', 'pending', '2026-12-29T00:00:00Z', '2026-12-21T00:00:00Z'), row('a', 'rejected', '2026-12-15T00:00:00Z')],
      NOW,
    );
    expect(m.get('a')?.status).toBe('pending');
  });
});
