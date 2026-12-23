/**
 * @fileoverview The captain's Sign-ups section (onboarding 3.1): every
 * group in words with counts, Invite opens the invite window for that
 * person on this team, Review opens this team's join requests, and only
 * this team's requests show.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderWithProviders, screen, userEvent } from '@/test/utils';

vi.mock('@/api/hooks/useCurrentMember', () => ({
  useMembersByIds: () => ({
    data: [
      { id: 'a', first_name: 'Amy', last_name: 'Lee', user_id: 'u-a', email: null },
      { id: 'b', first_name: 'Bo', last_name: 'Lee', user_id: null, email: 'bo@x.com' },
      { id: 'c', first_name: 'Cy', last_name: 'Lee', user_id: null, email: null },
    ],
  }),
}));
vi.mock('@/api/hooks', () => ({
  useInviteStatuses: () => ({
    getInviteStatus: (id: string) => id === 'b'
      ? { memberId: 'b', status: 'pending', isExpired: true, expiresAt: '2026-01-01', createdAt: '', email: 'bo@x.com', token: 't' }
      : null,
  }),
}));
vi.mock('@/api/hooks/useTeamJoinRequests', () => ({
  useTeamJoinRequests: () => ({
    data: [
      { request_id: 'r1', team_id: 't1', requester_name: 'Rex Ray' },
      { request_id: 'r9', team_id: 'other', requester_name: 'Not Mine' },
    ],
  }),
}));
vi.mock('@/components/InvitePlayerModal', () => ({
  InvitePlayerModal: (p: { playerId: string; playerName: string; teamId: string }) =>
    <p>inviting {p.playerId} {p.playerName} to {p.teamId}</p>,
}));

import { TeamSignupStatus } from './TeamSignupStatus';

const onShow = vi.fn();
const render = () =>
  renderWithProviders(<TeamSignupStatus teamId="t1" teamName="Pocket Pounderz" playerIds={['a', 'b', 'c']} onShowJoinRequests={onShow} />);

beforeEach(() => vi.clearAllMocks());

describe('TeamSignupStatus', () => {
  it('shows every group in words, with counts, and only this team\'s requests', () => {
    render();
    expect(screen.getByText('Sign-ups: 1 of 3 signed up')).toBeTruthy();
    expect(screen.getByText('Asked to join (1)')).toBeTruthy();
    expect(screen.getByText('Rex Ray')).toBeTruthy();
    expect(screen.queryByText('Not Mine')).toBeNull();
    expect(screen.getByText('Not invited yet (1)')).toBeTruthy();
    expect(screen.getByText('Invited (1)')).toBeTruthy();
    expect(screen.getByText('· Expired')).toBeTruthy();
    expect(screen.getByText('Signed up (1)')).toBeTruthy();
  });

  it('Invite opens the invite window for that person on this team; Review opens the requests', async () => {
    const user = userEvent.setup();
    render();
    await user.click(screen.getByRole('button', { name: 'Invite' }));
    expect(screen.getByText('inviting c Cy Lee to t1')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Review' }));
    expect(onShow).toHaveBeenCalledWith({ id: 't1', name: 'Pocket Pounderz' });
  });

  it('an expired invite offers Resend', () => {
    render();
    expect(screen.getByRole('button', { name: 'Resend' })).toBeTruthy();
  });
});
