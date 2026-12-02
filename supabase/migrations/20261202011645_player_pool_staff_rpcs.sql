-- Migration: Player Pool, Unit U1c (the owner / staff RPCs)
--
--   get_organization_player_pool(org)    the org's pool: id, open?, link token
--   get_player_pool(pool)                 everyone in the pool, with label inputs
--   set_pool_member(pool, member, ...)    hide / un-hide, owner note
--   set_player_pool_open(pool, open)      open / close the pool
--
-- All staff-only (is_player_pool_staff). Plan:
-- docs/plans/2026-12-01-001-feat-player-pool-plan.md (U1).

-- ============================================================================
-- get_organization_player_pool: find the org's pool (staff only)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_organization_player_pool(p_organization_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_pool player_pools;
BEGIN
  SELECT * INTO v_pool FROM player_pools
  WHERE pool_type = 'organization' AND owner_organization_id = p_organization_id;
  IF v_pool.id IS NULL OR NOT is_player_pool_staff(v_pool.id) THEN
    RETURN jsonb_build_object('found', false);
  END IF;
  RETURN jsonb_build_object('found', true, 'pool_id', v_pool.id,
                            'is_open', v_pool.is_open, 'join_token', v_pool.join_token);
END;
$$;

-- ============================================================================
-- get_player_pool: the owner's full list
-- ============================================================================
-- Everyone with a pool row (asked, invited, hidden, noted) UNION everyone who
-- has ever been on a team in this organization's seasons. History is read
-- live, never copied, so it can't go stale. The label itself is computed in
-- the app (src/playerPool/poolLabel.ts) from these inputs.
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
      'nights', coalesce(pm.nights, '{}'),
      'looking_for', pm.looking_for,
      'player_note', pm.player_note,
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
-- set_pool_member: hide / un-hide and the owner's private note
-- ============================================================================
-- NULL means "leave as is". A previous player with no row yet gets one
-- (source 'previous') to hold the hide or note.
CREATE OR REPLACE FUNCTION public.set_pool_member(
  p_pool_id uuid, p_member_id uuid, p_hidden boolean DEFAULT NULL, p_owner_note text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_player_pool_staff(p_pool_id) THEN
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
-- set_player_pool_open: open (findable in search) or closed (link only)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_player_pool_open(p_pool_id uuid, p_is_open boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_player_pool_staff(p_pool_id) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_allowed');
  END IF;
  UPDATE player_pools SET is_open = p_is_open, updated_at = now() WHERE id = p_pool_id;
  RETURN jsonb_build_object('ok', true, 'reason', 'saved');
END;
$$;

REVOKE ALL ON FUNCTION public.get_organization_player_pool(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_player_pool(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_pool_member(uuid, uuid, boolean, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_player_pool_open(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_organization_player_pool(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_player_pool(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_pool_member(uuid, uuid, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_player_pool_open(uuid, boolean) TO authenticated;
