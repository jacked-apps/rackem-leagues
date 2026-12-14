-- Migration: Player Pool, fixes from the pre-PR code review (2026-12-09)
--
--   1. send_player_pool_hello reused the remembered chat even when it no
--      longer held exactly today's league operators (e.g. the old one-to-one
--      chat after an admin was added), so a new admin never got the message.
--      Now a remembered chat is reused only when its current members are
--      exactly the player + today's operators; otherwise a new group is made.
--   2. search_player_pools cut to 25 by pool id, not by how well it matched,
--      so the best matches could be dropped and the order was random. Now the
--      best row per pool is picked first, then ordered by match, then cut.
--   3. set_pool_member would create a row for ANY member id, which put a
--      stranger's phone and email on that organization's list. Now it only
--      touches someone already in the pool or who has played for the
--      organization.
--   4. A player who joined through search couldn't open the page to leave
--      once the league operator closed the pool. By id, the page now also
--      opens for someone who is in that pool.
--   5. get_player_pool listed current teams in alphabetical day order; now
--      calendar order like everywhere else.

-- ============================================================================
-- 2. search_player_pools: best match per pool, THEN order and cut
-- ============================================================================
-- ============================================================================
-- Matches the organization name, its owner/admin names (the LO), its active
-- venues' name / city / zip, and the organization's city / zip. A field matches
-- when it CONTAINS the text, or (3+ characters) is a close spelling
-- (pg_trgm word_similarity), so "sam" and "sams biliards" both find
-- "Sam's Billiards". One row per pool, with the best match as `matched_on`.
CREATE OR REPLACE FUNCTION public.search_player_pools(p_query text)
RETURNS TABLE (pool_id uuid, owner_name text, city text, state text, matched_on text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_q text := btrim(coalesce(p_query, ''));
  v_like text;
BEGIN
  IF length(v_q) < 2 THEN RETURN; END IF;
  -- Escape LIKE wildcards so a typed % or _ is just a character.
  v_like := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';

  RETURN QUERY
  WITH fields AS (
    SELECT p.id AS pid, o.organization_name::text AS oname, o.organization_city::text AS ocity,
           o.organization_state::text AS ostate, f.label, f.val, f.prio
    FROM player_pools p
    JOIN organizations o ON o.id = p.owner_organization_id
    CROSS JOIN LATERAL (
      SELECT 'Organization'::text, o.organization_name::text, 1
      UNION ALL
      SELECT 'League operator', m.first_name || ' ' || m.last_name, 2
        FROM organization_staff s JOIN members m ON m.id = s.member_id
        WHERE s.organization_id = o.id AND s.position IN ('owner', 'admin')
      UNION ALL
      SELECT 'Venue', v.name::text, 3
        FROM venues v WHERE v.organization_id = o.id AND v.is_active
      UNION ALL
      SELECT 'City', v.city::text, 4
        FROM venues v WHERE v.organization_id = o.id AND v.is_active
      UNION ALL
      SELECT 'Zip', v.zip_code::text, 5
        FROM venues v WHERE v.organization_id = o.id AND v.is_active
      UNION ALL
      SELECT 'City', o.organization_city::text, 4
      UNION ALL
      SELECT 'Zip', o.organization_zip_code::text, 5
    ) AS f(label, val, prio)
    WHERE p.pool_type = 'organization' AND p.is_open
  ),
  hits AS (
    SELECT *, (val ILIKE v_like) AS contains,
           CASE WHEN length(v_q) >= 3 THEN word_similarity(v_q, val) ELSE 0 END AS sim
    FROM fields
  )
  -- Best match per pool: a real "contains" beats a close spelling, then the
  -- more specific field (organization name first), then the closer spelling.
  -- DISTINCT ON has to sort by pool first, so it picks inside a subquery and
  -- the outer query puts the best matches first before cutting to 25.
  SELECT b.pid, b.oname, b.ocity, b.ostate, b.matched
  FROM (
    SELECT DISTINCT ON (h.pid) h.pid, h.oname, h.ocity, h.ostate,
           h.label || ': ' || h.val AS matched, h.contains, h.prio, h.sim
    FROM hits h
    WHERE h.contains OR h.sim >= 0.5
    ORDER BY h.pid, h.contains DESC, h.prio, h.sim DESC
  ) b
  ORDER BY b.contains DESC, b.prio, b.sim DESC, b.oname
  LIMIT 25;
END;
$$;

-- ============================================================================
-- 3. set_pool_member: only people who belong on this list
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_pool_member(
  p_pool_id uuid, p_member_id uuid, p_hidden boolean DEFAULT NULL, p_owner_note text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_player_pool_staff(p_pool_id) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_allowed');
  END IF;

  -- Someone with no row yet may only be a previous player of THIS
  -- organization (the people get_player_pool lists from team history).
  -- Anyone else would be a stranger whose contact details we'd then show.
  IF NOT EXISTS (SELECT 1 FROM player_pool_members WHERE pool_id = p_pool_id AND member_id = p_member_id)
     AND NOT EXISTS (
       SELECT 1 FROM team_players tp
       JOIN seasons s ON s.id = tp.season_id
       JOIN leagues l ON l.id = s.league_id
       JOIN player_pools p ON p.owner_organization_id = l.organization_id
       WHERE p.id = p_pool_id AND tp.member_id = p_member_id) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_allowed');
  END IF;

  INSERT INTO player_pool_members AS pm (pool_id, member_id, source)
  VALUES (p_pool_id, p_member_id, 'previous')
  ON CONFLICT (pool_id, member_id) DO NOTHING;

  UPDATE player_pool_members SET
    hidden = coalesce(p_hidden, hidden),
    hidden_at = CASE WHEN p_hidden IS NULL THEN hidden_at
                     WHEN p_hidden THEN now() ELSE NULL END,
    -- An empty note clears it.
    owner_note = CASE WHEN p_owner_note IS NULL THEN owner_note
                      ELSE nullif(btrim(p_owner_note), '') END,
    updated_at = now()
  WHERE pool_id = p_pool_id AND member_id = p_member_id;

  RETURN jsonb_build_object('ok', true, 'reason', 'saved');
END;
$$;

-- ============================================================================
-- 4. get_player_pool_public: by id, open pools OR one the caller is in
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
      OR (p_token IS NULL AND id = p_pool_id AND (is_open OR EXISTS (
            -- Someone in the pool can always reach the page, e.g. to leave
            -- after the league operator closed it.
            SELECT 1 FROM player_pool_members pm
            WHERE pm.pool_id = player_pools.id AND pm.member_id = v_me
              AND pm.source <> 'previous' AND NOT pm.opted_out))));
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
-- 5. get_player_pool: current teams in calendar order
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
                         ORDER BY array_position(ARRAY['sunday','monday','tuesday','wednesday',
                                  'thursday','friday','saturday'], h.day_of_week::text), h.team_name)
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
-- 1. send_player_pool_hello: reuse a remembered chat only if it still fits
-- ============================================================================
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
    -- The remembered chat (from an earlier joining) only if its current
    -- members are exactly the player + today's operators. A one-to-one chat
    -- from when there was one operator, or a group from before an admin was
    -- added or removed, doesn't fit: someone would miss the message.
    SELECT cp.conversation_id INTO v_conv
    FROM conversation_participants cp
    WHERE cp.conversation_id = v_row.hello_conversation_id AND cp.left_at IS NULL
    GROUP BY cp.conversation_id
    HAVING array_agg(cp.user_id ORDER BY cp.user_id)
         = (SELECT array_agg(x ORDER BY x) FROM unnest(v_me || v_ops) AS x);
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

-- Same signatures as before, so the existing grants still apply.
