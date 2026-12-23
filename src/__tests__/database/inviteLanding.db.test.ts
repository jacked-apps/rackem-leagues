// @vitest-environment jsdom
/**
 * @fileoverview The invite landing page's data (Ed 2026-12-23), against local
 * Supabase:
 *  - fetchInviteDetails returns the whole invite signed out: the placeholder's
 *    nickname, the team's venue (name, city, state), season and league.
 *  - declineInviteFromEmail: with a real one-time key minted for the invited
 *    address, the invite becomes 'rejected' and THIS client stays signed out.
 *    A key for a different address can't decline it.
 *  - fetchPlaceholderGames: games per league the way stats count them
 *    (finished, confirmed by both teams, not a tiebreaker).
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { supabase } from '@/supabaseClient';
import { TEST_USERS, executeSql, requireSeed, closePostgresPool } from '@/test/dbTestUtils';
import { fetchInviteDetails } from '@/api/queries/inviteDetails';
import { declineInviteFromEmail } from '@/api/mutations/declineInviteFromEmail';
import { oneOffAuthClient } from '@/lib/oneOffAuthClient';
import { fetchPlaceholderGames } from '@/api/queries/placeholderGames';

/** Mint a real sign-in key for an existing account (what the email carries). */
async function mintKey(email: string): Promise<string> {
  const { error } = await oneOffAuthClient().auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  if (error) throw new Error(`could not request a key: ${error.message}`);
  const [row] = await executeSql(
    `SELECT ott.token_hash FROM auth.one_time_tokens ott JOIN auth.users u ON u.id = ott.user_id
      WHERE u.email = $1 ORDER BY ott.created_at DESC LIMIT 1`, [email]);
  requireSeed(row, 'a one-time key for the test address');
  return row.token_hash;
}

describe('invite landing (real DB)', () => {
  const members: string[] = [];
  let team: { id: string; team_name: string; venue_name: string; city: string; state: string; season_name: string; league_name: string; org: string };
  const tokens: string[] = [];

  /** A fresh placeholder (one pending invite per person + address) with an invite. */
  async function invite(email: string): Promise<string> {
    const [m] = await executeSql(
      `INSERT INTO members (first_name, last_name, nickname, city, state) VALUES ('Dennis', 'Wable', 'Dee', 'Testville', 'TX') RETURNING id`);
    members.push(m.id);
    const memberId = m.id;
    const [t] = await executeSql(
      `INSERT INTO invite_tokens (member_id, email, status, team_id) VALUES ($1, $2, 'pending', $3) RETURNING token`,
      [memberId, email, team.id]);
    tokens.push(t.token);
    return t.token;
  }

  beforeAll(async () => {
    const [t] = await executeSql(
      `SELECT t.id, t.team_name, v.name AS venue_name, v.city, v.state, s.season_name,
              league_display_name(l.id) AS league_name, o.organization_name AS org
         FROM teams t JOIN venues v ON v.id = t.home_venue_id JOIN seasons s ON s.id = t.season_id
         JOIN leagues l ON l.id = t.league_id JOIN organizations o ON o.id = l.organization_id
        ORDER BY t.id LIMIT 1`);
    requireSeed(t, 'a team with a home venue');
    team = t;
    await supabase.auth.signOut();
  });

  afterAll(async () => {
    await executeSql(`DELETE FROM invite_tokens WHERE token = ANY($1)`, [tokens]);
    await executeSql(`DELETE FROM members WHERE id = ANY($1)`, [members]);
    await closePostgresPool();
  });

  it('signed out, the invite has the nickname, venue, city, state, season, league and organization', async () => {
    const token = await invite(TEST_USERS.player.email);
    expect(await fetchInviteDetails(token)).toMatchObject({
      isValid: true, firstName: 'Dennis', lastName: 'Wable', nickname: 'Dee', teamName: team.team_name,
      venueName: team.venue_name, venueCity: team.city, venueState: team.state,
      seasonName: team.season_name, leagueName: team.league_name, organizationName: team.org,
    });
  });

  it("This isn't me with the invited address's key declines it, and leaves this device's sign-in alone", async () => {
    const token = await invite(TEST_USERS.player.email);
    const keyHash = await mintKey(TEST_USERS.player.email);
    // Someone else is signed in on this device; the decline must not touch it.
    await supabase.auth.signInWithPassword(TEST_USERS.operator);
    await declineInviteFromEmail({ token, keyHash, keyType: 'magiclink' });
    expect((await supabase.auth.getUser()).data.user?.email).toBe(TEST_USERS.operator.email);
    await supabase.auth.signOut();
    const [row] = await executeSql(`SELECT status FROM invite_tokens WHERE token = $1`, [token]);
    expect(row.status).toBe('rejected');
    expect((await fetchInviteDetails(token)).errorMessage).toBe('This invite was rejected');
  });

  it("a key for a different address can't decline someone else's invite", async () => {
    const token = await invite(TEST_USERS.player.email);
    const otherKey = await mintKey(TEST_USERS.operator.email);
    await expect(declineInviteFromEmail({ token, keyHash: otherKey, keyType: 'magiclink' }))
      .rejects.toThrow('This invite was sent to a different email address.');
    const [row] = await executeSql(`SELECT status FROM invite_tokens WHERE token = $1`, [token]);
    expect(row.status).toBe('pending');
  });

  it("counts a placeholder's games per league like stats do: tiebreakers left out", async () => {
    await supabase.auth.signInWithPassword(TEST_USERS.player);
    // Our own finished, confirmed match in the team's season (the CI seed has none).
    const [t] = await executeSql(`SELECT season_id, league_id, league_display_name(league_id) AS league_name FROM teams WHERE id = $1`, [team.id]);
    const [week] = await executeSql(
      `INSERT INTO season_weeks (season_id, scheduled_date, week_name, week_type) VALUES ($1, CURRENT_DATE - 1, 'ZZ Past', 'regular') RETURNING id`,
      [t.season_id]);
    const [away] = await executeSql(
      `INSERT INTO teams (season_id, league_id, team_name, roster_size) VALUES ($1, $2, 'ZZ Away', 5) RETURNING id`,
      [t.season_id, t.league_id]);
    const [m] = await executeSql(
      `INSERT INTO members (first_name, last_name, city, state) VALUES ('Games', 'Counted', 'Testville', 'TX') RETURNING id`);
    members.push(m.id);
    const [match] = await executeSql(
      `INSERT INTO matches (season_id, season_week_id, match_number, home_team_id, away_team_id, status, home_team_verified_by, away_team_verified_by)
       VALUES ($1, $2, 999, $3, $4, 'completed', $5, $5) RETURNING id`,
      [t.season_id, week.id, team.id, away.id, m.id]);
    expect(await fetchPlaceholderGames(m.id)).toEqual([]);

    const games = await executeSql(
      `INSERT INTO match_games (match_id, game_number, home_action, away_action, game_type, home_player_id, is_tiebreaker)
       VALUES ($1, 901, 'breaks', 'racks', 'eight_ball', $2, false),
              ($1, 902, 'racks', 'breaks', 'eight_ball', $2, false),
              ($1, 903, 'breaks', 'racks', 'eight_ball', $2, true)
       RETURNING id`, [match.id, m.id]);
    try {
      expect(await fetchPlaceholderGames(m.id)).toEqual([{ leagueName: t.league_name, games: 2 }]);
    } finally {
      await executeSql(`DELETE FROM match_games WHERE id = ANY($1)`, [games.map((g) => g.id)]);
      await executeSql(`DELETE FROM matches WHERE id = $1`, [match.id]);
      await executeSql(`DELETE FROM teams WHERE id = $1`, [away.id]);
      await executeSql(`DELETE FROM season_weeks WHERE id = $1`, [week.id]);
      await supabase.auth.signOut();
    }
  });
});
