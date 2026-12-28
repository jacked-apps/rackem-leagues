// @vitest-environment jsdom
/**
 * @fileoverview DB test for changing a season's start date (applySeasonStartChange).
 * Proves against the real local Postgres that moving the start:
 *  - re-dates every play week and the season-end break from the new first night,
 *    flowing around a fixed holiday,
 *  - drops a holiday that now falls before the season,
 *  - keeps every match bound to its original week row,
 *  - updates seasons.start_date / end_date and the league's start date,
 *  - leaves ANOTHER season's weeks alone,
 *  - still moves after the daily sweep auto-forfeited its first night (the night
 *    never happened), and clears those forfeits; another season's are left alone,
 *  - is all or nothing: a failure halfway changes nothing and names the step;
 *    a plan from an out-of-date schedule or touching another season is refused,
 *  - is refused once a match has been started.
 * Dates sit ~20 years ahead so every new start is in the future.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { randomUUID } from 'crypto';
import { executeSql } from '@/test/dbTestUtils';
import { supabase } from '@/supabaseClient';
import { applySeasonStartChange, seasonHasPlay } from '@/utils/applySeasonStartChange';

const ids = {
  member: randomUUID(), org: randomUUID(), league: randomUUID(),
  season: randomUUID(), other: randomUUID(), otherWeek: randomUUID(),
  w1: randomUUID(), w2: randomUUID(), hol: randomUUID(), brk: randomUUID(), po: randomUUID(),
  m1: randomUUID(), m2: randomUUID(), mPo: randomUUID(), mOther: randomUUID(), team: randomUUID(),
};

async function readWeeks(seasonId = ids.season) {
  return (await executeSql(
    `SELECT id, to_char(scheduled_date,'YYYY-MM-DD') AS date FROM season_weeks
      WHERE season_id=$1 ORDER BY scheduled_date`,
    [seasonId],
  )) as Array<{ id: string; date: string }>;
}

async function readSeason() {
  const rows = (await executeSql(
    `SELECT to_char(s.start_date,'YYYY-MM-DD') AS start, to_char(s.end_date,'YYYY-MM-DD') AS "end",
            to_char(l.league_start_date,'YYYY-MM-DD') AS league
       FROM seasons s JOIN leagues l ON l.id=s.league_id WHERE s.id=$1`,
    [ids.season],
  )) as Array<{ start: string; end: string; league: string }>;
  return rows[0];
}

async function readBindings() {
  const rows = (await executeSql(
    `SELECT id, season_week_id FROM matches WHERE season_id=$1 ORDER BY id`,
    [ids.season],
  )) as Array<{ id: string; season_week_id: string }>;
  return Object.fromEntries(rows.map((r) => [r.id, r.season_week_id]));
}

beforeAll(async () => {
  await executeSql(
    `INSERT INTO members (id, first_name, last_name, city, state) VALUES ($1,'Start','Tester','Town','ST')`,
    [ids.member],
  );
  await executeSql(
    `INSERT INTO organizations (id, created_by, organization_name, organization_address,
        organization_city, organization_state, organization_zip_code, organization_email,
        organization_phone, stripe_customer_id, payment_method_id, card_last4, card_brand,
        expiry_month, expiry_year, billing_zip)
     VALUES ($1,$2,'Start Org','1 St','Town','ST','00000','o@test.com','555','cus','pm','4242','visa',1,2030,'00000')`,
    [ids.org, ids.member],
  );
  await executeSql(
    `INSERT INTO leagues (id, organization_id, game_type, day_of_week, league_start_date)
     VALUES ($1,$2,'eight_ball','wednesday','2046-06-06')`,
    [ids.league, ids.org],
  );
  await executeSql(
    `INSERT INTO seasons (id, league_id, season_name, start_date, end_date, season_length)
     VALUES ($1,$3,'Start Season','2046-06-06','2046-07-04',10),
            ($2,$3,'Other Season','2046-06-06','2046-06-06',10)`,
    [ids.season, ids.other, ids.league],
  );
  const weekRows: Array<[string, string, string, string, string, string | null]> = [
    [ids.w1, ids.season, '2046-06-06', 'Week 1', 'regular', null],
    [ids.hol, ids.season, '2046-06-13', 'Holiday', 'blackout', 'Holiday'],
    [ids.w2, ids.season, '2046-06-20', 'Week 2', 'regular', null],
    [ids.brk, ids.season, '2046-06-27', 'Season End Break', 'blackout', null],
    [ids.po, ids.season, '2046-07-04', 'Playoffs', 'playoffs', null],
    // A different season on the same night: must not move.
    [ids.otherWeek, ids.other, '2046-06-06', 'Week 1', 'regular', null],
  ];
  for (const [id, season, date, name, type, notes] of weekRows) {
    await executeSql(
      `INSERT INTO season_weeks (id, season_id, scheduled_date, week_name, week_type, notes)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [id, season, date, name, type, notes],
    );
  }
  for (const [mid, weekId] of [[ids.m1, ids.w1], [ids.m2, ids.w2], [ids.mPo, ids.po]]) {
    await executeSql(
      `INSERT INTO matches (id, season_id, season_week_id, match_number, status)
       VALUES ($1,$2,$3,1,'scheduled')`,
      [mid, ids.season, weekId],
    );
  }
  await executeSql(
    `INSERT INTO teams (id, season_id, league_id, team_name, roster_size) VALUES ($1,$2,$3,'Sweep Team',5)`,
    [ids.team, ids.season, ids.league],
  );
  // Another season's match the sweep settled: must stay settled.
  await executeSql(
    `INSERT INTO matches (id, season_id, season_week_id, match_number, status, winner_team_id)
     VALUES ($1,$2,$3,1,'completed',$4)`,
    [ids.mOther, ids.other, ids.otherWeek, ids.team],
  );
});

afterAll(async () => {
  await executeSql(`DELETE FROM matches WHERE season_id IN ($1,$2)`, [ids.season, ids.other]);
  await executeSql(`DELETE FROM teams WHERE id=$1`, [ids.team]);
  await executeSql(`DELETE FROM season_weeks WHERE season_id IN ($1,$2)`, [ids.season, ids.other]);
  await executeSql(`DELETE FROM seasons WHERE id IN ($1,$2)`, [ids.season, ids.other]);
  await executeSql(`DELETE FROM leagues WHERE id=$1`, [ids.league]);
  await executeSql(`DELETE FROM organizations WHERE id=$1`, [ids.org]);
  await executeSql(`DELETE FROM members WHERE id=$1`, [ids.member]);
});

describe('applySeasonStartChange', () => {
  it('moves the season two weeks later around the holiday, matches stay bound', async () => {
    const before = await readBindings();
    // New start 7/15: the 7/08 holiday is now before the season and is dropped.
    const result = await applySeasonStartChange(ids.season, '2046-06-20');
    expect(result).toEqual({ success: true, newStartDate: '2046-06-20', newEndDate: '2046-07-11' });
    expect(await readWeeks()).toEqual([
      { id: ids.w1, date: '2046-06-20' },
      { id: ids.w2, date: '2046-06-27' },
      { id: ids.brk, date: '2046-07-04' },
      { id: ids.po, date: '2046-07-11' },
    ]);
    expect(await readSeason()).toEqual({ start: '2046-06-20', end: '2046-07-11', league: '2046-06-20' });
    expect(await readBindings()).toEqual(before);
    expect(await readWeeks(ids.other)).toEqual([{ id: ids.otherWeek, date: '2046-06-06' }]);
  });

  it('moves it back earlier', async () => {
    const result = await applySeasonStartChange(ids.season, '2046-06-06');
    expect(result.success).toBe(true);
    expect(await readWeeks()).toEqual([
      { id: ids.w1, date: '2046-06-06' },
      { id: ids.w2, date: '2046-06-13' },
      { id: ids.brk, date: '2046-06-20' },
      { id: ids.po, date: '2046-06-27' },
    ]);
    expect(await readSeason()).toEqual({ start: '2046-06-06', end: '2046-06-27', league: '2046-06-06' });
  });

  it('refuses a different night of the week and changes nothing', async () => {
    const result = await applySeasonStartChange(ids.season, '2046-06-07');
    expect(result.success).toBe(false);
    expect((await readWeeks())[0].date).toBe('2046-06-06');
  });

  it('moves a season whose first night was auto-forfeited, and clears those forfeits', async () => {
    // What sweep_auto_forfeits writes the morning after an unplayed night:
    // status 'completed' + a winner, but no start or finish time.
    await executeSql(
      `UPDATE matches SET status='completed', winner_team_id=$2 WHERE id=$1`,
      [ids.m1, ids.team],
    );
    expect(await seasonHasPlay(ids.season)).toBe(false);

    const result = await applySeasonStartChange(ids.season, '2046-06-13');
    expect(result.success).toBe(true);
    expect((await readWeeks())[0]).toEqual({ id: ids.w1, date: '2046-06-13' });

    const rows = (await executeSql(
      `SELECT id, status, winner_team_id FROM matches WHERE id IN ($1,$2)`,
      [ids.m1, ids.mOther],
    )) as Array<{ id: string; status: string; winner_team_id: string | null }>;
    const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
    expect(byId[ids.m1]).toMatchObject({ status: 'scheduled', winner_team_id: null });
    expect(byId[ids.mOther]).toMatchObject({ status: 'completed', winner_team_id: ids.team });
  });

  // --- All or nothing: the database function rolls back every write on failure ---

  /** Call the database function directly with a hand-made (bad) plan. */
  const rawMove = (over: Record<string, unknown>) =>
    supabase.rpc('change_season_start_date', {
      p_season_id: ids.season,
      p_expected_start: '2046-06-13',
      p_new_start: '2046-06-20',
      p_new_end: '2046-07-11',
      p_delete_week_ids: [],
      p_date_updates: [],
      ...over,
    } as never);

  it('a failure halfway through changes nothing, and names the step', async () => {
    const before = await readWeeks();
    const seasonBefore = await readSeason();
    // Landing week 1 on week 2's night (week 2 isn't moving) breaks the
    // one-week-per-night rule AFTER the parking step has already run.
    const { error } = await rawMove({
      p_date_updates: [{ id: ids.w1, date: '2046-06-20' }],
    });
    expect(error?.message).toMatch(/^START_STEP_FAILED: failed while landing week dates/);
    expect(error?.details).toMatch(/step=landing week dates; sqlstate=23505/);
    // Nothing moved: no week left parked, season dates untouched.
    expect(await readWeeks()).toEqual(before);
    expect(await readSeason()).toEqual(seasonBefore);
  });

  it('refuses a plan made from an out-of-date schedule', async () => {
    const { error } = await rawMove({ p_expected_start: '2046-06-06' });
    expect(error?.message).toMatch(/^START_SCHEDULE_CHANGED/);
    expect((await readWeeks())[0].date).toBe('2046-06-13');
  });

  it("refuses a plan that touches another season's week", async () => {
    const { error } = await rawMove({ p_date_updates: [{ id: ids.otherWeek, date: '2046-06-20' }] });
    expect(error?.message).toMatch(/^START_WEEK_NOT_IN_SEASON/);
    expect(await readWeeks(ids.other)).toEqual([{ id: ids.otherWeek, date: '2046-06-06' }]);
  });

  it('is locked once a match has been started', async () => {
    expect(await seasonHasPlay(ids.season)).toBe(false);
    await executeSql(`UPDATE matches SET started_at=now() WHERE id=$1`, [ids.m1]);
    expect(await seasonHasPlay(ids.season)).toBe(true);
    const result = await applySeasonStartChange(ids.season, '2046-06-20');
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/already been played/);
    expect((await readWeeks())[0].date).toBe('2046-06-13');
  });
});
