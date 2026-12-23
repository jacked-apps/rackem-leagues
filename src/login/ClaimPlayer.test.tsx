/**
 * @fileoverview The claim screen (ClaimPlayer) for an invite sent from
 * outside a team (onboarding 2.5, Ed 2026-12-22): a player on no team yet
 * joins the organization, so the screen names the organization and its
 * Player Pool instead of a blank team. A placeholder already on one team
 * still shows that team.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const db = vi.hoisted(() => ({ invite: {} as Record<string, unknown>, teams: [] as unknown[] }));

vi.mock('@/context/useUser', () => ({ useUser: () => ({ user: { id: 'u1' }, loading: false }) }));
vi.mock('../supabaseClient', () => ({
  supabase: {
    rpc: (name: string) =>
      Promise.resolve(name === 'get_invite_details' ? { data: [db.invite], error: null } : { data: false, error: null }),
    from: (table: string) => ({
      select: () => ({
        eq: () =>
          table === 'team_players'
            ? Promise.resolve({ data: db.teams, error: null })
            : { single: () => Promise.resolve({ data: null, error: { message: 'none' } }) },
      }),
    }),
  },
}));

import { ClaimPlayer } from './ClaimPlayer';

const INVITE = {
  is_valid: true, member_id: 'm1', placeholder_first_name: 'Robert', placeholder_last_name: 'Lipham',
  team_name: null, captain_name: 'Lee Operator', expires_at: '2027-01-01T00:00:00Z', error_message: null,
  invite_email: 'robert@example.com', organization_name: 'Valley League',
};

function renderClaim() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/claim-player?claim=m1&token=t1']}>
        <ClaimPlayer />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => { db.invite = INVITE; db.teams = []; });

describe('ClaimPlayer, invite with no team', () => {
  it('on no team: joins the organization and says they will be in its Player Pool', async () => {
    renderClaim();
    expect(await screen.findByRole('button', { name: 'Join Valley League' })).toBeInTheDocument();
    expect(screen.getByText("You'll be in their Player Pool, so they can put you on a team.")).toBeInTheDocument();
  });

  it('already on a team: shows that team, no Player Pool line', async () => {
    db.teams = [{ team_id: 't9', teams: { id: 't9', team_name: 'Pocket Pounderz' } }];
    renderClaim();
    expect(await screen.findByRole('button', { name: 'Join Pocket Pounderz' })).toBeInTheDocument();
    expect(screen.queryByText(/Player Pool/)).toBeNull();
  });
});
