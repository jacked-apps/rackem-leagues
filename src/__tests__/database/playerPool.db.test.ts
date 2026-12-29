/**
 * @fileoverview DB tests for the Player Pool (U1):
 *   supabase/migrations/20261202011505_player_pools.sql
 *   supabase/migrations/20261202011544_player_pool_public_rpcs.sql
 *   supabase/migrations/20261202011645_player_pool_staff_rpcs.sql
 *
 * Every case builds its own two organizations inside a transaction and rolls
 * back, so nothing is left in the shared DB. Expected values come from the
 * plan's rules (docs/plans/2026-12-01-001-feat-player-pool-plan.md):
 * pools are created automatically, search only finds OPEN pools, the link
 * makes you "invited", joining clears a hide, only staff see the list, and a
 * pool shows only its own organization's players.
 *
 * "I joined" message
 * (supabase/migrations/20261208223912_player_pool_interests_and_hello.sql,
 * supabase/migrations/20261209162610_player_pool_hello_carries_answers.sql,
 * Ed 2026-12-08 / 12-09): what the player picks goes only into the message,
 * never a column; the message comes FROM the player to the league operators
 * and lists only what they picked (this organization's running leagues, real
 * days and games); it goes once per joining (again after leaving and coming
 * back); several operators share one group chat.
 */

import { describe, it, expect } from 'vitest';
import { getPostgresPool } from '@/test/dbTestUtils';
import type { PoolClient } from 'pg';

interface World {
  poolA: string;
  tokenA: string;
  poolB: string;
  orgA: string;
  orgB: string;
  staffMember: string;
  staffUser: string;
  joinerUser: string;
  joinerMember: string;
  previousMember: string;
  otherOrgPlayer: string;
}

/** Run `fn` in a rolled-back transaction with a fresh two-org world. */
async function withWorld(fn: (c: PoolClient, w: World) => Promise<void>): Promise<void> {
  const c = await getPostgresPool().connect();
  try {
    await c.query('BEGIN');
    const w = await buildWorld(c);
    await fn(c, w);
  } finally {
    await c.query('ROLLBACK');
    c.release();
  }
}

/** Act as `userId` (null = signed out) for the rest of the transaction. */
async function as(c: PoolClient, userId: string | null): Promise<void> {
  await c.query(`SELECT set_config('request.jwt.claims', $1, true)`, [
    userId ? JSON.stringify({ sub: userId, role: 'authenticated' }) : '',
  ]);
}

async function one<T = Record<string, unknown>>(c: PoolClient, sql: string, args: unknown[] = []): Promise<T> {
  return (await c.query(sql, args)).rows[0] as T;
}

/** A user with an auth row + member row. Never signs in, so no identities row is needed. */
async function person(c: PoolClient, first: string, withAccount: boolean) {
  const userId = withAccount
    ? (await one<{ id: string }>(c, `INSERT INTO auth.users (id, email) VALUES (gen_random_uuid(), $1) RETURNING id`,
        [`${first.toLowerCase()}-${Date.now()}@pooltest.local`])).id
    : null;
  const { id } = await one<{ id: string }>(c,
    `INSERT INTO members (first_name, last_name, city, state, user_id) VALUES ($1, 'Pooltest', 'Mesa', 'AZ', $2) RETURNING id`,
    [first, userId]);
  return { userId, memberId: id };
}

async function org(c: PoolClient, name: string, createdBy: string): Promise<string> {
  return (await one<{ id: string }>(c,
    `INSERT INTO organizations (organization_name, organization_address, organization_city, organization_state,
       organization_zip_code, organization_email, organization_phone, stripe_customer_id, payment_method_id,
       card_last4, card_brand, expiry_month, expiry_year, billing_zip, created_by)
     VALUES ($1, '1 Main', 'Mesa', 'AZ', '85201', 'o@x.local', '5550000', 'c', 'p', '4242', 'visa', 1, 2030, '85201', $2)
     RETURNING id`, [name, createdBy])).id;
}

/** Put `memberId` on a team in a finished season of `orgId` (a previous player). */
async function playedFor(c: PoolClient, orgId: string, memberId: string): Promise<void> {
  const { id: leagueId } = await one<{ id: string }>(c,
    `INSERT INTO leagues (organization_id, game_type, day_of_week, league_start_date)
     VALUES ($1, 'nine_ball', 'sunday', '2025-01-05') RETURNING id`, [orgId]);
  const { id: seasonId } = await one<{ id: string }>(c,
    `INSERT INTO seasons (league_id, season_name, start_date, end_date, season_length, status)
     VALUES ($1, 'Pooltest Spring', '2025-01-05', '2025-04-20', 16, 'completed') RETURNING id`, [leagueId]);
  const { id: teamId } = await one<{ id: string }>(c,
    `INSERT INTO teams (season_id, league_id, team_name, roster_size) VALUES ($1, $2, 'Sharks', 5) RETURNING id`,
    [seasonId, leagueId]);
  await c.query(`INSERT INTO team_players (team_id, member_id, season_id) VALUES ($1, $2, $3)`,
    [teamId, memberId, seasonId]);
}

async function buildWorld(c: PoolClient): Promise<World> {
  const staff = await person(c, 'Staffy', true);
  const joiner = await person(c, 'Joiner', true);
  const previous = await person(c, 'Oldtimer', false);
  const otherPlayer = await person(c, 'Elsewhere', false);
  const orgA = await org(c, 'Pooltest Valley League', staff.memberId);
  // Creating an organization makes its creator the owner (existing trigger),
  // so org B gets a different owner and the staff user is staff of A only.
  const otherOwner = await person(c, 'Otherowner', true);
  const orgB = await org(c, 'Pooltest Other League', otherOwner.memberId);
  await playedFor(c, orgA, previous.memberId);
  await playedFor(c, orgB, otherPlayer.memberId);
  const poolA = await one<{ id: string; join_token: string }>(c,
    `SELECT id, join_token FROM player_pools WHERE owner_organization_id = $1`, [orgA]);
  const poolB = await one<{ id: string }>(c, `SELECT id FROM player_pools WHERE owner_organization_id = $1`, [orgB]);
  return {
    poolA: poolA.id, tokenA: poolA.join_token, poolB: poolB.id,
    orgA, orgB, staffMember: staff.memberId,
    staffUser: staff.userId!, joinerUser: joiner.userId!, joinerMember: joiner.memberId,
    previousMember: previous.memberId, otherOrgPlayer: otherPlayer.memberId,
  };
}

const search = async (c: PoolClient, q: string) =>
  (await c.query(`SELECT owner_name, matched_on FROM search_player_pools($1)`, [q])).rows;
const poolList = async (c: PoolClient, poolId: string) =>
  (await one<{ r: { found: boolean; members?: Record<string, unknown>[] } }>(c,
    `SELECT get_player_pool($1) AS r`, [poolId])).r;

/** A league of `orgId` with this status (Sunday 9-ball). */
const league = async (c: PoolClient, orgId: string, status: string) =>
  (await one<{ id: string }>(c,
    `INSERT INTO leagues (organization_id, game_type, day_of_week, league_start_date, status)
     VALUES ($1, 'nine_ball', 'sunday', '2026-12-06', $2) RETURNING id`, [orgId, status])).id;

/** Every message `memberId` sent, with who is in its chat (sorted ids). */
const hellos = async (c: PoolClient, memberId: string) =>
  (await c.query(
    `SELECT m.sender_id, m.content,
            (SELECT array_agg(cp.user_id::text ORDER BY cp.user_id::text) FROM conversation_participants cp
             WHERE cp.conversation_id = m.conversation_id) AS people
     FROM messages m WHERE m.sender_id = $1 ORDER BY m.created_at, m.id`, [memberId])).rows;

describe('Player Pool database', () => {
  it('gives every new organization an open organization pool', async () => {
    await withWorld(async (c, w) => {
      const pool = await one(c, `SELECT pool_type, is_open FROM player_pools WHERE id = $1`, [w.poolA]);
      expect(pool).toEqual({ pool_type: 'organization', is_open: true });
    });
  });

  it('refuses a pool whose owner does not match its type', async () => {
    await withWorld(async (c, w) => {
      await expect(c.query(
        `INSERT INTO player_pools (pool_type, owner_member_id) VALUES ('organization', $1)`, [w.joinerMember],
      )).rejects.toThrow(/player_pools_owner_matches_type/);
    });
  });

  it('search finds an open pool by a misspelled name, and skips it once closed', async () => {
    await withWorld(async (c, w) => {
      await as(c, null);
      expect(await search(c, 'pooltest valy')).toContainEqual(
        { owner_name: 'Pooltest Valley League', matched_on: 'Organization: Pooltest Valley League' });
      await c.query(`UPDATE player_pools SET is_open = false WHERE id = $1`, [w.poolA]);
      const names = (await search(c, 'pooltest valy')).map((r) => r.owner_name);
      expect(names).not.toContain('Pooltest Valley League');
    });
  });

  it('joining through the link is "invited", and through search is "prospect"', async () => {
    await withWorld(async (c, w) => {
      await as(c, w.joinerUser);
      await c.query(`SELECT join_player_pool($1, $2)`, [w.poolA, w.tokenA]);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolB]);
      const rows = (await c.query(
        `SELECT pool_id, source FROM player_pool_members WHERE member_id = $1`, [w.joinerMember])).rows;
      expect(rows).toContainEqual({ pool_id: w.poolA, source: 'invited' });
      expect(rows).toContainEqual({ pool_id: w.poolB, source: 'prospect' });
    });
  });

  it('a signed-out caller cannot join, and nobody can join a closed pool without the link', async () => {
    await withWorld(async (c, w) => {
      await as(c, null);
      expect((await one<{ r: unknown }>(c, `SELECT join_player_pool($1, NULL) AS r`, [w.poolA])).r)
        .toEqual({ ok: false, reason: 'not_signed_in' });
      await c.query(`UPDATE player_pools SET is_open = false WHERE id = $1`, [w.poolA]);
      await as(c, w.joinerUser);
      expect((await one<{ r: unknown }>(c, `SELECT join_player_pool($1, NULL) AS r`, [w.poolA])).r)
        .toEqual({ ok: false, reason: 'closed' });
    });
  });

  it('staff see previous players and joiners, but not another organization\'s players', async () => {
    await withWorld(async (c, w) => {
      await as(c, w.joinerUser);
      await c.query(`SELECT join_player_pool($1, $2)`, [w.poolA, w.tokenA]);
      await as(c, w.staffUser);
      const ids = (await poolList(c, w.poolA)).members!.map((m) => m.member_id);
      expect(ids).toEqual(expect.arrayContaining([w.previousMember, w.joinerMember]));
      expect(ids).not.toContain(w.otherOrgPlayer);
      expect(ids).toHaveLength(2);
    });
  });

  it('a player who is not staff gets nothing back', async () => {
    await withWorld(async (c, w) => {
      await as(c, w.joinerUser);
      expect(await poolList(c, w.poolA)).toEqual({ found: false });
    });
  });

  it('hiding a previous player saves a row; a stranger can\'t be put on the list that way', async () => {
    await withWorld(async (c, w) => {
      await as(c, w.staffUser);
      await c.query(`SELECT set_pool_member($1, $2, true, 'moved away')`, [w.poolA, w.previousMember]);
      expect(await one(c, `SELECT hidden, owner_note, source FROM player_pool_members WHERE pool_id = $1 AND member_id = $2`,
        // Oldtimer is a placeholder on an org A team, so (20261229002726) they're
        // already in the pool as 'team'; hiding updates that row.
        [w.poolA, w.previousMember])).toEqual({ hidden: true, owner_note: 'moved away', source: 'team' });
      // Never played here, never joined: refused, and their contact details
      // don't appear on this organization's list.
      expect((await one<{ r: unknown }>(c, `SELECT set_pool_member($1, $2, NULL, 'x') AS r`, [w.poolA, w.otherOrgPlayer])).r)
        .toEqual({ ok: false, reason: 'not_allowed' });
      expect((await poolList(c, w.poolA)).members!.map((m) => m.member_id)).not.toContain(w.otherOrgPlayer);
    });
  });

  it('a hidden player who joins again is back on the list', async () => {
    await withWorld(async (c, w) => {
      await as(c, w.joinerUser);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolA]);
      await as(c, w.staffUser);
      await c.query(`SELECT set_pool_member($1, $2, true)`, [w.poolA, w.joinerMember]);
      await as(c, w.joinerUser);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolA]);
      expect(await one(c, `SELECT hidden, source FROM player_pool_members WHERE pool_id = $1 AND member_id = $2`,
        [w.poolA, w.joinerMember])).toEqual({ hidden: false, source: 'prospect' });
    });
  });

  it('a player in a pool can still open its page after it closes (to leave); others can\'t', async () => {
    await withWorld(async (c, w) => {
      await as(c, w.joinerUser);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolA]);
      await c.query(`UPDATE player_pools SET is_open = false WHERE id = $1`, [w.poolA]);
      const page = (await one<{ r: { found: boolean; me: { in_pool: boolean } } }>(c,
        `SELECT get_player_pool_public($1) AS r`, [w.poolA])).r;
      expect(page).toMatchObject({ found: true, me: { in_pool: true } });
      expect((await one<{ r: unknown }>(c, `SELECT leave_player_pool($1) AS r`, [w.poolA])).r)
        .toEqual({ ok: true, reason: 'left', removed_from: [] });
      // Having left, the closed pool is hidden from them again, as from anyone.
      expect((await one<{ r: unknown }>(c, `SELECT get_player_pool_public($1) AS r`, [w.poolA])).r)
        .toEqual({ found: false });
    });
  });

  it('search puts the best matches first and keeps them when there are more than 25', async () => {
    await withWorld(async (c, w) => {
      // 30 organizations whose CITY is "Zorbaville", plus one whose NAME is.
      for (let i = 0; i < 30; i++) {
        const o = await org(c, `Pooltest Filler ${i}`, w.staffMember);
        await c.query(`UPDATE organizations SET organization_city = 'Zorbaville' WHERE id = $1`, [o]);
      }
      await c.query(`UPDATE organizations SET organization_name = 'Zorbaville Pool League' WHERE id = $1`, [w.orgB]);
      await as(c, null);
      const rows = await search(c, 'zorbaville');
      expect(rows).toHaveLength(25);
      expect(rows[0]).toEqual({ owner_name: 'Zorbaville Pool League', matched_on: 'Organization: Zorbaville Pool League' });
    });
  });

  it('the staff list shows current teams in calendar order', async () => {
    await withWorld(async (c, w) => {
      for (const [day, team] of [['friday', 'Aardvarks'], ['sunday', 'Zebras']]) {
        const { id: lg } = await one<{ id: string }>(c,
          `INSERT INTO leagues (organization_id, game_type, day_of_week, league_start_date, status)
           VALUES ($1, 'eight_ball', $2, '2026-12-06', 'active') RETURNING id`, [w.orgA, day]);
        const { id: season } = await one<{ id: string }>(c,
          `INSERT INTO seasons (league_id, season_name, start_date, end_date, season_length, status)
           VALUES ($1, 'Pooltest Winter', '2026-12-06', '2027-03-28', 16, 'active') RETURNING id`, [lg]);
        const { id: t } = await one<{ id: string }>(c,
          `INSERT INTO teams (season_id, league_id, team_name, roster_size) VALUES ($1, $2, $3, 5) RETURNING id`,
          [season, lg, team]);
        await c.query(`INSERT INTO team_players (team_id, member_id, season_id) VALUES ($1, $2, $3)`,
          [t, w.previousMember, season]);
      }
      await as(c, w.staffUser);
      const prev = (await poolList(c, w.poolA)).members!.find((m) => m.member_id === w.previousMember)!;
      expect((prev.current_teams as { day_of_week: string }[]).map((t) => t.day_of_week)).toEqual(['sunday', 'friday']);
    });
  });

  it('stores nothing a player picks: the pool row has no columns for it', async () => {
    await withWorld(async (c) => {
      const cols = (await c.query(
        `SELECT column_name FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'player_pool_members'
           AND column_name IN ('nights', 'games', 'league_ids', 'looking_for', 'player_note')`)).rows;
      expect(cols).toEqual([]);
    });
  });

  it('the "I joined" message comes from the player, to the league operator, listing what they picked, once', async () => {
    await withWorld(async (c, w) => {
      const sunday9 = await league(c, w.orgA, 'active');
      await as(c, w.joinerUser);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolA]);
      const sent = (await one<{ r: { reason: string; conversation_id: string } }>(c,
        `SELECT send_player_pool_hello($1, $2, '{sunday,monday,tuesday,wednesday,thursday,friday,saturday}',
                '{eight_ball}', 'need_team', ' hi ') AS r`, [w.poolA, [sunday9]])).r;
      expect(sent.reason).toBe('sent');
      const msgs = await hellos(c, w.joinerMember);
      expect(msgs).toEqual([{
        sender_id: w.joinerMember,
        content: 'Hi! I just joined the Pooltest Valley League Player Pool.\nLeagues: Sunday 9-ball\nNights: Any night'
          + '\nGames: 8-ball\nLooking for: I need a team\nNote: hi',
        people: [w.joinerMember, w.staffMember].sort(),
      }]);
      // The page's "Message ..." button opens that same chat.
      const me = (await one<{ r: { me: Record<string, unknown> } }>(c,
        `SELECT get_player_pool_public($1) AS r`, [w.poolA])).r.me;
      expect(me).toMatchObject({ opted_out: false, in_pool: true, hello_sent: true, hello_conversation_id: sent.conversation_id });
      // A newcomer from search: not on a team or staff there.
      expect(me).toMatchObject({ belongs: false, is_staff: false });
      // A second press (double tap, second tab) sends nothing more.
      expect((await one<{ r: { reason: string } }>(c, `SELECT send_player_pool_hello($1) AS r`, [w.poolA])).r.reason).toBe('already_sent');
      expect(await hellos(c, w.joinerMember)).toHaveLength(1);
    });
  });

  it('the message names only this organization\'s running leagues, and drops made-up days, games and choices', async () => {
    await withWorld(async (c, w) => {
      const running = await league(c, w.orgA, 'active');
      const finished = await league(c, w.orgA, 'completed');
      const elsewhere = await league(c, w.orgB, 'active');
      await as(c, w.joinerUser);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolA]);
      await c.query(`SELECT send_player_pool_hello($1, $2, '{friday,funday,tuesday}', '{ten_ball,snooker,eight_ball}', 'boss')`,
        [w.poolA, [running, finished, elsewhere]]);
      expect((await hellos(c, w.joinerMember)).map((m) => m.content)).toEqual([
        'Hi! I just joined the Pooltest Valley League Player Pool.\nLeagues: Sunday 9-ball'
          + '\nNights: Tuesday, Friday\nGames: 8-ball, 10-ball',
      ]);
    });
  });

  it('"Just tell them I\'m here" with nothing answered sends only the first line', async () => {
    await withWorld(async (c, w) => {
      await as(c, w.joinerUser);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolA]);
      await c.query(`SELECT send_player_pool_hello($1)`, [w.poolA]);
      expect((await hellos(c, w.joinerMember)).map((m) => m.content))
        .toEqual(['Hi! I just joined the Pooltest Valley League Player Pool.']);
    });
  });

  it('pressing Add me again while in does not send again; leaving and coming back does', async () => {
    await withWorld(async (c, w) => {
      await as(c, w.joinerUser);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolA]);
      await c.query(`SELECT send_player_pool_hello($1)`, [w.poolA]);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolA]);
      expect((await one<{ r: { reason: string } }>(c, `SELECT send_player_pool_hello($1) AS r`, [w.poolA])).r.reason).toBe('already_sent');
      await c.query(`SELECT leave_player_pool($1)`, [w.poolA]);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolA]);
      expect((await one<{ r: { reason: string } }>(c, `SELECT send_player_pool_hello($1) AS r`, [w.poolA])).r.reason).toBe('sent');
      expect(await hellos(c, w.joinerMember)).toHaveLength(2);
    });
  });

  it('with two league operators, the message goes to one group chat with both', async () => {
    await withWorld(async (c, w) => {
      const admin = await person(c, 'Adminny', true);
      await c.query(`INSERT INTO organization_staff (organization_id, member_id, position) VALUES ($1, $2, 'admin')`,
        [w.orgA, admin.memberId]);
      await as(c, w.joinerUser);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolA]);
      await c.query(`SELECT send_player_pool_hello($1)`, [w.poolA]);
      expect((await hellos(c, w.joinerMember)).map((m) => m.people))
        .toEqual([[w.joinerMember, w.staffMember, admin.memberId].sort()]);
    });
  });

  it('an admin added later still gets the message when the player comes back', async () => {
    await withWorld(async (c, w) => {
      // First joining: one operator, so the message goes to a one-to-one chat.
      await as(c, w.joinerUser);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolA]);
      await c.query(`SELECT send_player_pool_hello($1)`, [w.poolA]);
      // An admin joins the organization; the player leaves and comes back.
      const admin = await person(c, 'Lateadmin', true);
      await c.query(`INSERT INTO organization_staff (organization_id, member_id, position) VALUES ($1, $2, 'admin')`,
        [w.orgA, admin.memberId]);
      await c.query(`SELECT leave_player_pool($1)`, [w.poolA]);
      await c.query(`SELECT join_player_pool($1, NULL)`, [w.poolA]);
      await c.query(`SELECT send_player_pool_hello($1)`, [w.poolA]);
      // Both messages share one transaction timestamp, so compare without order.
      const chats = (await hellos(c, w.joinerMember)).map((m) => m.people);
      expect(chats).toHaveLength(2);
      expect(chats).toEqual(expect.arrayContaining([
        [w.joinerMember, w.staffMember].sort(),
        [w.joinerMember, w.staffMember, admin.memberId].sort(),
      ]));
    });
  });

  it('lists running leagues in calendar order on the organization page', async () => {
    await withWorld(async (c, w) => {
      await c.query(
        `INSERT INTO leagues (organization_id, game_type, day_of_week, league_start_date, status)
         VALUES ($1, 'eight_ball', 'tuesday', '2026-12-08', 'active'), ($1, 'nine_ball', 'sunday', '2026-12-06', 'active'),
                ($1, 'eight_ball', 'saturday', '2026-12-12', 'active')`, [w.orgA]);
      await as(c, null);
      const page = (await one<{ r: { leagues: { day_of_week: string }[] } }>(c,
        `SELECT get_player_pool_public($1) AS r`, [w.poolA])).r;
      // The world already has one Sunday league (the previous player's season).
      expect(page.leagues.map((l) => l.day_of_week)).toEqual(['sunday', 'sunday', 'tuesday', 'saturday']);
    });
  });
});
