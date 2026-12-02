-- Migration: Player Pool, Unit U1b (the player-facing RPCs)
--
--   search_player_pools(q)        anon-safe search over OPEN pools
--   get_player_pool_public(...)   anon-safe organization page (by id or link token)
--   join_player_pool(...)         signed-in player joins / updates their answers
--   leave_player_pool(pool)       signed-in player asks not to be contacted
--
-- Public reads return names, cities and league nights only: never a phone or
-- email. Plan: docs/plans/2026-12-01-001-feat-player-pool-plan.md (U1).
-- Part 1 only has organization pools; tournament / personal pools come later.

-- ============================================================================
-- search_player_pools: one box, type anything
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
  SELECT DISTINCT ON (h.pid) h.pid, h.oname, h.ocity, h.ostate, h.label || ': ' || h.val
  FROM hits h
  WHERE h.contains OR h.sim >= 0.5
  -- Best match per pool: a real "contains" beats a close spelling, then the
  -- more specific field (organization name first), then the closer spelling.
  ORDER BY h.pid, h.contains DESC, h.prio, h.sim DESC
  LIMIT 25;
END;
$$;

-- ============================================================================
-- get_player_pool_public: the organization page
-- ============================================================================
-- By id: only OPEN pools (that's what search links to). By token: any pool
-- (the owner handed out the link). Returns {found:false} otherwise.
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
        SELECT jsonb_agg(jsonb_build_object('day_of_week', l.day_of_week, 'game_type', l.game_type)
                         ORDER BY l.day_of_week)
        FROM leagues l WHERE l.organization_id = o.id AND l.status = 'active'), '[]'::jsonb),
      -- The caller's own answers. "hidden" is the owner's private choice, so
      -- it is deliberately not included.
      'me', CASE WHEN v_mine.id IS NULL THEN NULL ELSE jsonb_build_object(
        'nights', v_mine.nights, 'looking_for', v_mine.looking_for,
        'player_note', v_mine.player_note, 'opted_out', v_mine.opted_out,
        'in_pool', v_mine.source <> 'previous' AND NOT v_mine.opted_out) END
    )
    FROM organizations o WHERE o.id = v_pool.owner_organization_id
  );
END;
$$;

-- ============================================================================
-- join_player_pool: "Add me to the pool" (also used to change answers)
-- ============================================================================
-- Through the link -> 'invited'. Through search -> 'prospect' (open pools only).
-- Invited sticks once earned. Joining again clears the owner's hide and the
-- player's opt-out: a player who raises their hand is back (label Returning).
CREATE OR REPLACE FUNCTION public.join_player_pool(
  p_pool_id uuid, p_token uuid, p_nights text[], p_looking_for text, p_note text DEFAULT NULL)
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

  INSERT INTO player_pool_members AS pm
    (pool_id, member_id, source, nights, looking_for, player_note, requested_at)
  VALUES (v_pool.id, v_me, v_source, coalesce(p_nights, '{}'), p_looking_for,
          nullif(btrim(p_note), ''), now())
  ON CONFLICT (pool_id, member_id) DO UPDATE SET
    source = CASE WHEN pm.source = 'invited' OR excluded.source = 'invited'
                  THEN 'invited' ELSE 'prospect' END,
    nights = excluded.nights,
    looking_for = excluded.looking_for,
    player_note = excluded.player_note,
    requested_at = now(),
    hidden = false, hidden_at = NULL, opted_out = false,
    updated_at = now();

  RETURN jsonb_build_object('ok', true, 'reason', 'joined');
END;
$$;

-- ============================================================================
-- leave_player_pool: "Remove me from this list" (don't contact me)
-- ============================================================================
-- Keeps the row so a previous player stays in the history, marked opted out.
CREATE OR REPLACE FUNCTION public.leave_player_pool(p_pool_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_me uuid := get_current_member_id();
BEGIN
  IF v_me IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_signed_in'); END IF;
  IF NOT EXISTS (SELECT 1 FROM player_pools WHERE id = p_pool_id) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  INSERT INTO player_pool_members AS pm (pool_id, member_id, source, opted_out)
  VALUES (p_pool_id, v_me, 'previous', true)
  ON CONFLICT (pool_id, member_id) DO UPDATE SET opted_out = true, updated_at = now();

  RETURN jsonb_build_object('ok', true, 'reason', 'left');
END;
$$;

GRANT EXECUTE ON FUNCTION public.search_player_pools(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_player_pool_public(uuid, uuid) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.join_player_pool(uuid, uuid, text[], text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_player_pool(uuid, uuid, text[], text, text) TO authenticated;
REVOKE ALL ON FUNCTION public.leave_player_pool(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leave_player_pool(uuid) TO authenticated;
