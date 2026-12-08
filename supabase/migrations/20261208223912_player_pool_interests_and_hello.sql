-- Migration: Player Pool, what a new player is interested in + the "I joined" message
--
-- Ed, 2026-12-08: tapping "Add me to the pool" puts the player on the league
-- operator's list right away (no approval). The next screen says "Great!
-- You're in ... We're letting <LO> know. Can we tell them what you're
-- interested in?" and offers the organization's running leagues, OR days and
-- games (each with Any), what they're looking for, and a note. Its button
-- ("Just tell them I'm here" / "Send") sends the league operators a message.
--
--   player_pool_members.games         8/9/10-ball interest ('{}' = not said)
--   player_pool_members.league_ids    running leagues they ticked
--   player_pool_members.hello_sent_at when the "I joined" message went out
--   player_pool_members.hello_conversation_id  the group chat it went to
--                                     (reused, so a returning player doesn't
--                                     start a second group)
--   get_player_pool_public            leagues now carry id + division; `me`
--                                     carries games, league_ids, hello_sent
--   join_player_pool                  + p_games, p_league_ids (all answers
--                                     optional now); a returning player gets
--                                     a fresh hello
--   send_player_pool_hello(pool)      the message, from the player, to the
--                                     organization's league operators
--
-- The message is a normal message FROM the player (not a system note), so it
-- reaches the operators' phones like any message and they can reply right
-- there. It only goes out when the player presses the button: nothing is ever
-- posted in someone's name without them pressing it.

-- ============================================================================
-- 1. New columns
-- ============================================================================
ALTER TABLE public.player_pool_members
  ADD COLUMN IF NOT EXISTS games text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS league_ids uuid[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS hello_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS hello_conversation_id uuid
    REFERENCES public.conversations(id) ON DELETE SET NULL;

ALTER TABLE public.player_pool_members DROP CONSTRAINT IF EXISTS player_pool_members_games_check;
ALTER TABLE public.player_pool_members ADD CONSTRAINT player_pool_members_games_check
  CHECK (games <@ ARRAY['eight_ball', 'nine_ball', 'ten_ball']::text[]);

-- ============================================================================
-- 2. get_player_pool_public: leagues with id/division, `me` with the new answers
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
      -- The caller's own answers. "hidden" is the owner's private choice, so
      -- it is deliberately not included.
      'me', CASE WHEN v_mine.id IS NULL THEN NULL ELSE jsonb_build_object(
        'nights', v_mine.nights, 'games', v_mine.games, 'league_ids', v_mine.league_ids,
        'looking_for', v_mine.looking_for,
        'player_note', v_mine.player_note, 'opted_out', v_mine.opted_out,
        'in_pool', v_mine.source <> 'previous' AND NOT v_mine.opted_out,
        'hello_sent', v_mine.hello_sent_at IS NOT NULL) END
    )
    FROM organizations o WHERE o.id = v_pool.owner_organization_id
  );
END;
$$;

-- ============================================================================
-- 3. join_player_pool: every answer optional, plus games and leagues
-- ============================================================================
-- The old 5-argument version is dropped so the two can't be confused; calls
-- with 4 or 5 arguments still land here through the defaults.
DROP FUNCTION IF EXISTS public.join_player_pool(uuid, uuid, text[], text, text);

CREATE OR REPLACE FUNCTION public.join_player_pool(
  p_pool_id uuid, p_token uuid,
  p_nights text[] DEFAULT '{}', p_looking_for text DEFAULT NULL, p_note text DEFAULT NULL,
  p_games text[] DEFAULT '{}', p_league_ids uuid[] DEFAULT '{}')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_me uuid := get_current_member_id();
  v_pool player_pools;
  v_source text;
  v_leagues uuid[];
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

  -- Keep only this organization's running leagues (a stale or foreign id is dropped).
  SELECT coalesce(array_agg(l.id), '{}') INTO v_leagues
  FROM leagues l
  WHERE l.id = ANY (coalesce(p_league_ids, '{}'))
    AND l.organization_id = v_pool.owner_organization_id AND l.status = 'active';

  INSERT INTO player_pool_members AS pm
    (pool_id, member_id, source, nights, games, league_ids, looking_for, player_note, requested_at)
  VALUES (v_pool.id, v_me, v_source, coalesce(p_nights, '{}'), coalesce(p_games, '{}'), v_leagues,
          p_looking_for, nullif(btrim(p_note), ''), now())
  ON CONFLICT (pool_id, member_id) DO UPDATE SET
    source = CASE WHEN pm.source = 'invited' OR excluded.source = 'invited'
                  THEN 'invited' ELSE 'prospect' END,
    nights = excluded.nights,
    games = excluded.games,
    league_ids = excluded.league_ids,
    looking_for = excluded.looking_for,
    player_note = excluded.player_note,
    requested_at = now(),
    -- Someone coming back (they had left, or were only a past player) gets a
    -- fresh "I joined" message; changing answers while in the pool doesn't.
    hello_sent_at = CASE WHEN pm.opted_out OR pm.source = 'previous'
                         THEN NULL ELSE pm.hello_sent_at END,
    hidden = false, hidden_at = NULL, opted_out = false,
    updated_at = now();

  RETURN jsonb_build_object('ok', true, 'reason', 'joined');
END;
$$;

-- ============================================================================
-- 4. send_player_pool_hello: "Just tell them I'm here" / "Send"
-- ============================================================================
-- From the player to the organization's owner + admins who have an account.
-- One operator: their direct chat (reused if it exists). Several: one group
-- chat, remembered on the pool row and reused. Sent once per joining; a
-- second press says 'already_sent' (double taps, two tabs).

/** Words for a game type, matching src/playerPool/poolText.ts gameLabel. */
CREATE OR REPLACE FUNCTION public.player_pool_game_label(p_game text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_game WHEN 'eight_ball' THEN '8-ball' WHEN 'nine_ball' THEN '9-ball'
                     WHEN 'ten_ball' THEN '10-ball' ELSE p_game END;
$$;

CREATE OR REPLACE FUNCTION public.send_player_pool_hello(p_pool_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_me uuid := get_current_member_id();
  v_row player_pool_members;
  v_org organizations;
  v_ops uuid[];
  v_conv uuid;
  v_text text;
  v_part text;
  v_days constant text[] := ARRAY['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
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

  SELECT string_agg(initcap(l.day_of_week) || ' ' || player_pool_game_label(l.game_type)
                    || coalesce(' (' || nullif(btrim(l.division), '') || ')', ''),
                    ', ' ORDER BY array_position(v_days, l.day_of_week::text), l.game_type)
  INTO v_part FROM leagues l WHERE l.id = ANY (v_row.league_ids);
  IF v_part IS NOT NULL THEN v_text := v_text || E'\nLeagues: ' || v_part; END IF;

  IF cardinality(v_row.nights) = 7 THEN
    v_text := v_text || E'\nNights: Any night';
  ELSIF cardinality(v_row.nights) > 0 THEN
    SELECT string_agg(initcap(d), ', ' ORDER BY i) INTO v_part
    FROM unnest(v_days) WITH ORDINALITY AS t(d, i) WHERE d = ANY (v_row.nights);
    v_text := v_text || E'\nNights: ' || v_part;
  END IF;

  IF cardinality(v_row.games) = 3 THEN
    v_text := v_text || E'\nGames: Any game';
  ELSIF cardinality(v_row.games) > 0 THEN
    SELECT string_agg(player_pool_game_label(g), ', ' ORDER BY g) INTO v_part
    FROM unnest(v_row.games) AS g;
    v_text := v_text || E'\nGames: ' || v_part;
  END IF;

  IF v_row.looking_for IS NOT NULL THEN
    v_text := v_text || E'\nLooking for: ' || CASE v_row.looking_for
      WHEN 'need_team' THEN 'I need a team' WHEN 'have_team' THEN 'I''m bringing a team'
      ELSE 'Sub only' END;
  END IF;
  IF v_row.player_note IS NOT NULL THEN
    v_text := v_text || E'\nNote: ' || v_row.player_note;
  END IF;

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

REVOKE ALL ON FUNCTION public.join_player_pool(uuid, uuid, text[], text, text, text[], uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_player_pool(uuid, uuid, text[], text, text, text[], uuid[]) TO authenticated;
REVOKE ALL ON FUNCTION public.send_player_pool_hello(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_player_pool_hello(uuid) TO authenticated;
