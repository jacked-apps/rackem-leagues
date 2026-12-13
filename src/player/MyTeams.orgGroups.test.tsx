/**
 * @fileoverview My Teams grouped by organization (Ed, 2026-12-13): each team
 * sits under its organization's name; where the Player Pool is on, the name
 * opens the organization's page and pool-only organizations get a heading;
 * in production every heading is a plain name and pools aren't fetched.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { within } from '@testing-library/react';
import { renderWithProviders, screen } from '@/test/utils';
import { MyTeams } from './MyTeams';

const env = vi.hoisted(() => ({ production: false }));
vi.mock('@/config/environment', () => ({
  get isProduction() {
    return env.production;
  },
  isStaging: false,
  isDevelopment: true,
  env: 'development',
  ENV_BANNER_CONFIG: {},
  applyEnvironmentBranding: () => {},
}));

const hooks = vi.hoisted(() => ({ teams: [] as unknown[], pools: [] as unknown[], poolsEnabled: [] as boolean[] }));
vi.mock('@/api/hooks', () => ({
  useMemberId: () => 'me',
  usePlayerTeams: () => ({ data: hooks.teams, isLoading: false, error: null }),
  useCaptainTeamEditData: () => ({ data: undefined, isLoading: false }),
}));
vi.mock('@/api/hooks/usePlayerPool', () => ({
  useMyPlayerPools: (_memberId: string, enabled: boolean) => {
    hooks.poolsEnabled.push(enabled);
    return { data: enabled ? hooks.pools : undefined };
  },
}));
vi.mock('@/api/hooks/useResolvedLeaguePrefs', () => ({ useResolvedLeaguePrefs: () => ({ data: undefined }) }));
vi.mock('@/hooks/useCaptainReupPrompt', () => ({ useCaptainReupPrompt: () => ({ data: [] }) }));
vi.mock('@/onboarding/components/JoinRequestList', () => ({ JoinRequestList: () => null }));
vi.mock('@/player/PlayerRoster', () => ({ PlayerRoster: () => null }));
vi.mock('@/components/VenueWithMaps', () => ({ VenueWithMaps: () => null }));
vi.mock('@/onboarding/InviteMyTeamButton', () => ({ InviteMyTeamButton: () => null }));

/** A team row the way getPlayerTeams returns it, trimmed to what My Teams reads. */
function team(id: string, name: string, org: { id: string; name: string; poolId: string; open: boolean }) {
  return {
    team_id: id,
    teams: {
      id, team_name: name, captain_id: 'someone', roster_size: 5,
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

const TESTER = { id: 'o1', name: 'Tester Org', poolId: 'p1', open: true };
const SECOND = { id: 'o2', name: 'Second Org', poolId: 'p2', open: true };

const render = () => renderWithProviders(<MyTeams />, { initialRoute: '/my-teams' });
const group = (name: string) => screen.getByRole('region', { name });

describe('My Teams grouped by organization', () => {
  beforeEach(() => {
    env.production = false;
    hooks.teams = [team('t1', 'Team A', TESTER), team('t3', 'Team C', SECOND), team('t2', 'Team B', TESTER)];
    hooks.pools = [{ poolId: 'p9', organizationId: 'o9', organizationName: 'Pool Only Org' }];
    hooks.poolsEnabled = [];
  });

  it('puts each team under its organization', () => {
    render();
    expect(within(group('Tester Org')).getByText('Team A')).toBeInTheDocument();
    expect(within(group('Tester Org')).getByText('Team B')).toBeInTheDocument();
    expect(within(group('Tester Org')).queryByText('Team C')).toBeNull();
    expect(within(group('Second Org')).getByText('Team C')).toBeInTheDocument();
  });

  it("the organization's name opens its page, and a pool-only organization gets a heading", () => {
    render();
    expect(screen.getByRole('link', { name: 'Tester Org' })).toHaveAttribute('href', '/pool/p1');
    expect(screen.getByRole('link', { name: 'Pool Only Org' })).toHaveAttribute('href', '/pool/p9');
    expect(within(group('Pool Only Org')).getByText("You're in their Player Pool. No team yet.")).toBeInTheDocument();
  });

  it('a player with no team sees the pools they are in first, then how to get on a team', () => {
    hooks.teams = [];
    render();
    const org = screen.getByRole('link', { name: 'Pool Only Org' });
    const noTeams = screen.getByText("You're not on any teams yet");
    expect(org).toHaveAttribute('href', '/pool/p9');
    // The organization comes before the "not on any teams" card on the page.
    expect(org.compareDocumentPosition(noTeams) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('Back goes to Home, so a player on a team can always get there', () => {
    render();
    expect(screen.getByRole('link', { name: /home/i })).toHaveAttribute('href', '/');
  });

  it('in production: plain names, no pool-only headings, pools not fetched', () => {
    env.production = true;
    render();
    expect(within(group('Tester Org')).getByText('Team A')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Tester Org' })).toBeNull();
    expect(screen.queryByText('Pool Only Org')).toBeNull();
    expect(hooks.poolsEnabled.every((e) => e === false)).toBe(true);
  });
});
