// @vitest-environment jsdom
/**
 * @fileoverview fetchJoinRequestConversations (src/api/queries/
 * joinRequestConversations.ts) against the local DB. Messages pins a chat
 * when it is a two-person chat between me and someone whose join request
 * waits on me. A group chat with them, a chat they left, or a chat with
 * someone else must not be pinned.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Pool } from 'pg';
import { closePostgresPool, getPostgresPool } from '@/test/dbTestUtils';
import { fetchJoinRequestConversations } from '@/api/queries/joinRequestConversations';

describe('fetchJoinRequestConversations', () => {
  let pool: Pool;
  const members: string[] = [];
  const conversations: string[] = [];

  async function member(first: string) {
    const id = (await pool.query<{ id: string }>(
      `INSERT INTO members (first_name, last_name, city, state) VALUES ($1, 'Pin', 'Testville', 'TX') RETURNING id`, [first])).rows[0].id;
    members.push(id);
    return id;
  }

  /** A hand-made chat (no type) with these people; `left` have left it. */
  async function chat(people: string[], left: string[] = []) {
    const id = (await pool.query<{ id: string }>(
      `INSERT INTO conversations (auto_managed, conversation_type, scope_type) VALUES (false, NULL, 'none') RETURNING id`)).rows[0].id;
    conversations.push(id);
    for (const p of people) {
      await pool.query(
        `INSERT INTO conversation_participants (conversation_id, user_id, left_at)
         VALUES ($1, $2, CASE WHEN $3 THEN now() END)`,
        [id, p, left.includes(p)]);
    }
    return id;
  }

  beforeAll(() => { pool = getPostgresPool(); });
  afterAll(async () => {
    await pool.query('DELETE FROM conversation_participants WHERE conversation_id = ANY($1)', [conversations]);
    await pool.query('DELETE FROM conversations WHERE id = ANY($1)', [conversations]);
    await pool.query('DELETE FROM members WHERE id = ANY($1)', [members]);
    await closePostgresPool();
  });

  it('finds only my two-person chat with the requester', async () => {
    const me = await member('Me');
    const requester = await member('Requester');
    const someoneElse = await member('Else');

    const dm = await chat([me, requester]);
    const group = await chat([me, requester, someoneElse]);
    const otherDm = await chat([me, someoneElse]);
    const leftDm = await chat([me, requester], [requester]);

    const found = await fetchJoinRequestConversations(me, [dm, group, otherDm, leftDm], [requester]);

    expect([...found.entries()]).toEqual([[dm, requester]]);
  });
});
