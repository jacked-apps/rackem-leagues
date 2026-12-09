-- Migration: Player Pool, the "I joined" message carries the answers (none stored)
--
-- Ed, 2026-12-09: the Player Pool is just "who could play for us". What a
-- player wants right now (Tuesday 8-ball, sub only, ...) belongs to the
-- planned "looking for a team" want ads (docs/list/2026-12-09-want-ads.md),
-- which will get their own tables. For now the player's picks go into the
-- message to the league operators and nowhere else; the message is the record.
--
--   player_pool_members  drop nights, games, league_ids, looking_for, player_note
--   get_player_pool_public `me` = in_pool, opted_out, hello_sent, hello_conversation_id
--   get_player_pool      (staff list) without the dropped fields
--   join_player_pool(pool, token)  just "add me" (the answer arguments are gone)
--   send_player_pool_hello(pool, leagues, nights, games, looking_for, note)
--                        builds the message from what was picked on screen
--
-- Nothing here is live anywhere yet (the pool is gated and unmerged), so no
-- answers are lost by dropping the columns.

-- ============================================================================
-- 1. Functions that read the columns go first, then the columns
-- ============================================================================
DROP FUNCTION IF EXISTS public.join_player_pool(uuid, uuid, text[], text, text, text[], uuid[]);
DROP FUNCTION IF EXISTS public.send_player_pool_hello(uuid);

ALTER TABLE public.player_pool_members
  DROP COLUMN IF EXISTS nights,
  DROP COLUMN IF EXISTS games,
  DROP COLUMN IF EXISTS league_ids,
  DROP COLUMN IF EXISTS looking_for,
  DROP COLUMN IF EXISTS player_note;

-- ============================================================================
-- 2. get_player_pool_public: `me` is only where they stand
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_player_pool_public(p_pool_id uuid DEFAULT NULL, p_token uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_pool player_pools;
  v_me uuid := get_current_member_id();
  v_mine player_pool_members;
BEGIN
  SELECT * INTO v_pool FROM player_pools
  WHERE pool_type = 'organization'
    AND ((p_token IS NOT NULL AND join_token = p_token)
      OR (p_token IS NULL AND id = p_pool_id AND is_open));
  IF v_pool.id IS NULL THEN RETURN jsonb_build_object('found', false); END IF;

  IF v_me IS NOT NULL THEN
    SELECT * INTO v_mine FROM player_pool_members WHERE pool_id = v_pool.id AND member_id = v_me;
  END IF;

  RETURN (
    SELECT jsonb_build_object(
      'found', true,
      'pool_id', v_pool.id,
      'via_link', p_token IS NOT NULL,
      'owner_name', o.organization_name,
      'city', o.organization_city,
      'state', o.organization_state,
      'operators', coalesce((
        SELECT jsonb_agg(m.first_name || ' ' || m.last_name ORDER BY s.position DESC)
        FROM organization_staff s JOIN members m ON m.id = s.member_id
        WHERE s.organization_id = o.id AND s.position IN ('owner', 'admin')), '[]'::jsonb),
      'venues', coalesce((
        SELECT jsonb_agg(jsonb_build_object('name', v.name, 'city', v.city) ORDER BY v.name)
        FROM venues v WHERE v.organization_id = o.id AND v.is_active), '[]'::jsonb),
      'leagues', coalesce((
        SELECT jsonb_agg(jsonb_build_object('id', l.id, 'day_of_week', l.day_of_week,
                                            'game_type', l.game_type, 'division', l.division)
                         -- Calendar order (Sunday first), not alphabetical.
                         ORDER BY array_position(ARRAY['sunday','monday','tuesday','wednesday',
                                  'thursday','friday','saturday'], l.day_of_week::text), l.game_type)
        FROM leagues l WHERE l.organization_id = o.id AND l.status = 'active'), '[]'::jsonb),
      -- Where the caller stands. "hidden" is the owner's private choice, so
      -- it is deliberately not included.
      'me', CASE WHEN v_mine.id IS NULL THEN NULL ELSE jsonb_build_object(
        'opted_out', v_mine.opted_out,
        'in_pool', v_mine.source <> 'previous' AND NOT v_mine.opted_out,
        'hello_sent', v_mine.hello_sent_at IS NOT NULL,
        'hello_conversation_id', v_mine.hello_conversation_id) END
    )
    FROM organizations o WHERE o.id = v_pool.owner_organization_id
  );
END;
$$;

-- ============================================================================
-- 3. get_player_pool (staff list): same as before minus the dropped fields
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_player_pool(p_pool_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_org uuid;
BEGIN
  IF NOT is_player_pool_staff(p_pool_id) THEN
    RETURN jsonb_build_object('found', false);
  END IF;
  SELECT owner_organization_id INTO v_org FROM player_pools WHERE id = p_pool_id;

  RETURN jsonb_build_object('found', true, 'members', coalesce((
    WITH history AS (
      -- Every team spot this person ever had in this organization.
      SELECT tp.member_id, s.season_name, s.end_date, s.status AS season_status,
             t.team_name, t.status AS team_status, l.day_of_week
      FROM team_players tp
      JOIN teams t ON t.id = tp.team_id
      JOIN seasons s ON s.id = tp.season_id
      JOIN leagues l ON l.id = s.league_id
      WHERE l.organization_id = v_org
    ),
    people AS (
      SELECT member_id FROM history
      UNION
      SELECT member_id FROM player_pool_members WHERE pool_id = p_pool_id
    )
    SELECT jsonb_agg(jsonb_build_object(
      'member_id', m.id,
      'first_name', m.first_name,
      'last_name', m.last_name,
      'nickname', m.nickname,
      'phone', m.phone,
      'email', m.email,
      'has_account', m.user_id IS NOT NULL,
      'played_before', EXISTS (SELECT 1 FROM history h WHERE h.member_id = m.id),
      'last_played', (
        SELECT jsonb_build_object('season_name', h.season_name, 'end_date', h.end_date)
        FROM history h WHERE h.member_id = m.id ORDER BY h.end_date DESC LIMIT 1),
      -- Teams in seasons that haven't finished yet ("On a team").
      'current_teams', coalesce((
        SELECT jsonb_agg(jsonb_build_object('team_name', h.team_name, 'day_of_week', h.day_of_week)
                         ORDER BY h.day_of_week, h.team_name)
        FROM history h
        WHERE h.member_id = m.id AND h.team_status = 'active'
          AND h.season_status IN ('upcoming', 'scheduled', 'active')), '[]'::jsonb),
      'source', pm.source,
      'owner_note', pm.owner_note,
      'hidden', coalesce(pm.hidden, false),
      'opted_out', coalesce(pm.opted_out, false),
      'requested_at', pm.requested_at
    ) ORDER BY m.last_name, m.first_name)
    FROM people p
    JOIN members m ON m.id = p.member_id
    LEFT JOIN player_pool_members pm ON pm.pool_id = p_pool_id AND pm.member_id = m.id
  ), '[]'::jsonb));
END;
$$;

-- ============================================================================
-- 4. join_player_pool(pool, token): "Add me to the pool"
-- ============================================================================
CREATE OR REPLACE FUNCTION public.join_player_pool(p_pool_id uuid, p_token uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_me uuid := get_current_member_id();
  v_pool player_pools;
  v_source text;
BEGIN
  IF auth.uid() IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_signed_in'); END IF;
  IF v_me IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'no_member'); END IF;

  SELECT * INTO v_pool FROM player_pools WHERE id = p_pool_id;
  IF v_pool.id IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_found'); END IF;

  IF p_token IS NOT NULL AND p_token = v_pool.join_token THEN
    v_source := 'invited';
  ELSIF v_pool.is_open THEN
    v_source := 'prospect';
  ELSE
    RETURN jsonb_build_object('ok', false, 'reason', 'closed');
  END IF;

  INSERT INTO player_pool_members AS pm (pool_id, member_id, source, requested_at)
  VALUES (v_pool.id, v_me, v_source, now())
  ON CONFLICT (pool_id, member_id) DO UPDATE SET
    source = CASE WHEN pm.source = 'invited' OR excluded.source = 'invited'
                  THEN 'invited' ELSE 'prospect' END,
    requested_at = now(),
    -- Someone coming back (they had left, or were only a past player) gets a
    -- fresh "I joined" message.
    hello_sent_at = CASE WHEN pm.opted_out OR pm.source = 'previous'
                         THEN NULL ELSE pm.hello_sent_at END,
    hidden = false, hidden_at = NULL, opted_out = false,
    updated_at = now();

  RETURN jsonb_build_object('ok', true, 'reason', 'joined');
END;
$$;

-- ============================================================================
-- 5. send_player_pool_hello: "Just tell them I'm here" / "Send"
-- ============================================================================
-- From the player to the organization's owner + admins who have an account.
-- One operator: their direct chat (reused if it exists). Several: one group
-- chat, remembered on the pool row and reused. Sent once per joining; a
-- second press says 'already_sent' (double taps, two tabs).
--
-- The answers arrive as arguments and are only written into the message.
-- Anything not on the allowed lists (a foreign league, a made-up day) is
-- dropped rather than refused, so a stale screen still sends.
CREATE OR REPLACE FUNCTION public.send_player_pool_hello(
  p_pool_id uuid,
  p_league_ids uuid[] DEFAULT '{}', p_nights text[] DEFAULT '{}', p_games text[] DEFAULT '{}',
  p_looking_for text DEFAULT NULL, p_note text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_me uuid := get_current_member_id();
  v_row player_pool_members;
  v_org organizations;
  v_ops uuid[];
  v_conv uuid;
  v_text text;
  v_part text;
  v_count int;
  v_note text := left(nullif(btrim(p_note), ''), 500);
  v_days constant text[] := ARRAY['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
  v_games constant text[] := ARRAY['eight_ball','nine_ball','ten_ball'];
BEGIN
  IF v_me IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_signed_in'); END IF;

  SELECT * INTO v_row FROM player_pool_members WHERE pool_id = p_pool_id AND member_id = v_me
    FOR UPDATE;
  IF v_row.id IS NULL OR v_row.opted_out OR v_row.source = 'previous' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_in_pool');
  END IF;
  IF v_row.hello_sent_at IS NOT NULL THEN
    RETURN jsonb_build_object('ok', true, 'reason', 'already_sent');
  END IF;

  SELECT o.* INTO v_org FROM organizations o
  JOIN player_pools p ON p.owner_organization_id = o.id WHERE p.id = p_pool_id;

  -- The league operators to tell (never the player themselves).
  SELECT coalesce(array_agg(DISTINCT m.id), '{}') INTO v_ops
  FROM organization_staff s JOIN members m ON m.id = s.member_id
  WHERE s.organization_id = v_org.id AND s.position IN ('owner', 'admin')
    AND m.user_id IS NOT NULL AND m.id <> v_me;
  -- Nobody to tell (e.g. the only operator joined their own pool): count it
  -- as done, so the player isn't asked again on every visit.
  IF cardinality(v_ops) = 0 THEN
    UPDATE player_pool_members SET hello_sent_at = now(), updated_at = now() WHERE id = v_row.id;
    RETURN jsonb_build_object('ok', true, 'reason', 'no_operator');
  END IF;

  -- The message. Every line after the first appears only if they answered it.
  v_text := 'Hi! I just joined the ' || v_org.organization_name || ' Player Pool.';

  -- Leagues: only this organization's running ones.
  SELECT string_agg(initcap(l.day_of_week::text) || ' ' || player_pool_game_label(l.game_type::text)
                    || coalesce(' (' || nullif(btrim(l.division), '') || ')', ''),
                    ', ' ORDER BY array_position(v_days, l.day_of_week::text), l.game_type)
  INTO v_part FROM leagues l
  WHERE l.id = ANY (coalesce(p_league_ids, '{}'))
    AND l.organization_id = v_org.id AND l.status = 'active';
  IF v_part IS NOT NULL THEN v_text := v_text || E'\nLeagues: ' || v_part; END IF;

  -- Nights, in calendar order; all seven reads "Any night".
  SELECT count(*), string_agg(initcap(d), ', ' ORDER BY i) INTO v_count, v_part
  FROM unnest(v_days) WITH ORDINALITY AS t(d, i) WHERE d = ANY (coalesce(p_nights, '{}'));
  IF v_count = 7 THEN v_text := v_text || E'\nNights: Any night';
  ELSIF v_count > 0 THEN v_text := v_text || E'\nNights: ' || v_part; END IF;

  -- Games, 8 then 9 then 10; all three reads "Any game".
  SELECT count(*), string_agg(player_pool_game_label(g), ', ' ORDER BY i) INTO v_count, v_part
  FROM unnest(v_games) WITH ORDINALITY AS t(g, i) WHERE g = ANY (coalesce(p_games, '{}'));
  IF v_count = 3 THEN v_text := v_text || E'\nGames: Any game';
  ELSIF v_count > 0 THEN v_text := v_text || E'\nGames: ' || v_part; END IF;

  IF p_looking_for IN ('need_team', 'have_team', 'sub_only') THEN
    v_text := v_text || E'\nLooking for: ' || CASE p_looking_for
      WHEN 'need_team' THEN 'I need a team' WHEN 'have_team' THEN 'I''m bringing a team'
      ELSE 'Sub only' END;
  END IF;
  IF v_note IS NOT NULL THEN v_text := v_text || E'\nNote: ' || v_note; END IF;

  -- Where it goes.
  IF cardinality(v_ops) = 1 THEN
    v_conv := create_dm_conversation(v_me, v_ops[1]);
  ELSE
    SELECT c.id INTO v_conv FROM conversations c WHERE c.id = v_row.hello_conversation_id;
    IF v_conv IS NULL THEN
      v_conv := create_group_conversation(v_me,
        (SELECT first_name || ' ' || last_name FROM members WHERE id = v_me)
          || ' · ' || v_org.organization_name || ' Player Pool',
        v_me || v_ops);
    END IF;
  END IF;

  INSERT INTO messages (conversation_id, sender_id, content) VALUES (v_conv, v_me, v_text);

  UPDATE player_pool_members SET hello_sent_at = now(), hello_conversation_id = v_conv,
                                 updated_at = now()
  WHERE id = v_row.id;

  RETURN jsonb_build_object('ok', true, 'reason', 'sent', 'conversation_id', v_conv);
END;
$$;

REVOKE ALL ON FUNCTION public.join_player_pool(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_player_pool(uuid, uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.send_player_pool_hello(uuid, uuid[], text[], text[], text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_player_pool_hello(uuid, uuid[], text[], text[], text, text) TO authenticated;
