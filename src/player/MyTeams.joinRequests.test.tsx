/**
 * @fileoverview My Teams: a captain sees how many join requests wait on each
 * team, on the team's card, and the marker opens that team's Join requests
 * window (onboarding 2.2, Ed 2026-12-22). Not inside Edit Team: that screen
 * saves the whole roster as opened, which would drop an approved player.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent } from '@testing-library/react';
import { renderWithProviders, screen } from '@/test/utils';
import { MyTeams } from './MyTeams';

const hooks = vi.hoisted(() => ({ teams: [] as unknown[], pools: [] as unknown[], requests: [] as unknown[] }));
vi.mock('@/api/hooks', () => ({
  useMemberId: () => 'me',
  usePlayerTeams: () => ({ data: hooks.teams, isLoading: false, error: null }),
  useCaptainTeamEditData: () => ({ data: undefined, isLoading: false }),
}));
vi.mock('@/api/hooks/usePlayerPool', () => ({
  useMyPlayerPools: () => ({ data: hooks.pools }),
}));
vi.mock('@/api/hooks/useResolvedLeaguePrefs', () => ({ useResolvedLeaguePrefs: () => ({ data: undefined }) }));
vi.mock('@/hooks/useCaptainReupPrompt', () => ({ useCaptainReupPrompt: () => ({ data: [] }) }));
vi.mock('@/onboarding/components/JoinRequestList', () => ({
  JoinRequestList: ({ teamId }: { teamId?: string }) => (teamId ? <p>requests for {teamId}</p> : null),
}));
vi.mock('@/api/hooks/useTeamJoinRequests', () => ({ useTeamJoinRequests: () => ({ data: hooks.requests }) }));
vi.mock('@/player/PlayerRoster', () => ({ PlayerRoster: () => null }));
vi.mock('@/components/VenueWithMaps', () => ({ VenueWithMaps: () => null }));
vi.mock('@/onboarding/InviteMyTeamButton', () => ({ InviteMyTeamButton: () => null }));

/** A team row the way getPlayerTeams returns it, trimmed to what My Teams reads. */
function team(id: string, name: string, org: { id: string; name: string; poolId: string; open: boolean }, captainId = 'me') {
  return {
    team_id: id,
    teams: {
      id, team_name: name, captain_id: captainId, roster_size: 5,
      captain: { id: 'someone', first_name: 'Cap', last_name: 'Tain', system_player_number: 1, bca_member_number: null },
      venue: null, team_players: [],
      season: {
        id: 's1', season_name: 'S',
        league: {
          id: 'l1', game_type: 'eight_ball', day_of_week: 'tuesday', division: null, league_start_date: '',
          organization: {
            id: org.id, organization_name: org.name,
            player_pools: [{ id: org.poolId, pool_type: 'organization', is_open: org.open }],
          },
        },
      },
    },
  };
}

const ORG = { id: 'o1', name: 'Tester Org', poolId: 'p1', open: true };
const req = (teamId: string, n: number) => ({ request_id: `r${teamId}${n}`, team_id: teamId });

describe('My Teams join request marker', () => {
  beforeEach(() => {
    hooks.teams = [team('t1', 'Team A', ORG), team('t2', 'Team B', ORG), team('t3', 'Team C', ORG, 'someone')];
    hooks.pools = [];
    hooks.requests = [req('t1', 1), req('t1', 2), req('t3', 1)];
  });

  it('shows the count on a team I captain, nothing on a team with none waiting or one I only play on', () => {
    renderWithProviders(<MyTeams />, { initialRoute: '/my-teams' });
    expect(screen.getByRole('button', { name: '2 join requests waiting' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^\d+ join requests? waiting$/ })).toHaveLength(1);
  });

  it("the marker opens that team's Join requests window", () => {
    renderWithProviders(<MyTeams />, { initialRoute: '/my-teams' });
    fireEvent.click(screen.getByRole('button', { name: '2 join requests waiting' }));
    expect(screen.getByRole('dialog', { name: 'Join requests: Team A' })).toBeInTheDocument();
    expect(screen.getByText('requests for t1')).toBeInTheDocument();
  });
});
