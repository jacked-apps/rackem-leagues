#!/usr/bin/env node
/**
 * @fileoverview Fresh dev leagues — LOCAL database only.
 *
 * Rebuilds the three seed leagues of "Tester Org" (3v3 old school, Standard 5v5,
 * Fargo 5v5) so their seasons start this week, on each league's own night. Keeps
 * the logins, the players, the org and the venue.
 *
 * The full `database/dev_starting_point.sql` also works, but it starts everything
 * over: the dev logins and players are deleted and re-made, which wipes their
 * messages, races and anything else made with them. This script is the light
 * version. It reuses the seed's league steps (STEP 5 through STEPS 6 + 7) straight
 * from that file, so the two never drift.
 *
 * Only those three leagues are replaced (found by their fixed seed ids); any other
 * league in the org is left alone.
 * Everything runs in one transaction: if any part fails, nothing changes.
 *
 * Usage: pnpm run dev:fresh-seasons
 */
import fs from 'node:fs';
import pg from 'pg';

// Hard-wired to the local Supabase database — never a hosted project.
const LOCAL_DB = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const ORG = '01010101-cccc-cccc-cccc-010101010101';
/** The three seed leagues' fixed ids (see STEP 5 / STEPS 6 + 7 of the seed). */
const SEED_LEAGUES = [
  '0c0c0c0c-1111-1111-1111-0c0c0c0c0c0c',
  '0c0c0c0c-1111-2222-2222-0c0c0c0c0c0c',
  '0c0c0c0c-1111-3333-3333-0c0c0c0c0c0c',
].map((id) => `'${id}'`).join(', ');
const SEED = 'database/dev_starting_point.sql';

/** The seed's league steps: from the STEP 5 header up to the Summary block. */
function leagueSteps() {
  const sql = fs.readFileSync(SEED, 'utf8');
  const start = sql.indexOf('-- STEP 5: LEAGUE');
  const end = sql.indexOf('-- Summary');
  if (start < 0 || end < start) throw new Error(`Could not find the league steps in ${SEED}`);
  // Back up to the start of each "=====" banner line so comments stay whole.
  return sql.slice(sql.lastIndexOf('\n', start) + 1, sql.lastIndexOf('-- ====', end));
}

/** Delete the three seed leagues, children first (matches before teams). */
const CLEANUP = `
CREATE TEMP TABLE _m ON COMMIT DROP AS
  SELECT m.id FROM matches m JOIN seasons s ON s.id = m.season_id
  JOIN leagues l ON l.id = s.league_id WHERE l.id IN (${SEED_LEAGUES});
DELETE FROM match_tiebreaker_lineups WHERE tiebreaker_id IN
  (SELECT id FROM match_tiebreakers WHERE match_id IN (SELECT id FROM _m));
DELETE FROM match_tiebreakers WHERE match_id IN (SELECT id FROM _m);
DELETE FROM match_lineups WHERE match_id IN (SELECT id FROM _m);
DELETE FROM match_games WHERE match_id IN (SELECT id FROM _m);
DELETE FROM matches WHERE id IN (SELECT id FROM _m);
DELETE FROM season_weeks WHERE season_id IN (SELECT s.id FROM seasons s
  JOIN leagues l ON l.id = s.league_id WHERE l.id IN (${SEED_LEAGUES}));
DELETE FROM seasons WHERE league_id IN (SELECT id FROM leagues WHERE id IN (${SEED_LEAGUES}));
DELETE FROM team_players WHERE team_id IN (SELECT t.id FROM teams t
  JOIN leagues l ON l.id = t.league_id WHERE l.id IN (${SEED_LEAGUES}));
DELETE FROM teams WHERE league_id IN (SELECT id FROM leagues WHERE id IN (${SEED_LEAGUES}));
DELETE FROM league_venues WHERE league_id IN (SELECT id FROM leagues WHERE id IN (${SEED_LEAGUES}));
DELETE FROM preferences WHERE entity_type = 'league'
  AND entity_id IN (SELECT id FROM leagues WHERE id IN (${SEED_LEAGUES}));
DELETE FROM leagues WHERE id IN (${SEED_LEAGUES});
`;

const client = new pg.Client({ connectionString: LOCAL_DB });
await client.connect();
try {
  await client.query('BEGIN');
  await client.query(CLEANUP);
  await client.query(leagueSteps());
  await client.query('COMMIT');
  const { rows } = await client.query(
    `SELECT l.division, l.day_of_week, s.start_date::text AS starts, s.end_date::text AS ends
       FROM leagues l JOIN seasons s ON s.league_id = l.id
      WHERE l.organization_id = $1 ORDER BY s.start_date`,
    [ORG],
  );
  console.log('Fresh leagues ready:');
  console.table(rows);
} catch (err) {
  await client.query('ROLLBACK');
  console.error('Nothing changed — the rebuild failed:', err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
