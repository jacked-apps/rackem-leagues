-- =============================================================================
-- search_players: the one search behind the new Player Picker (Ed 2026-12-29)
-- =============================================================================
-- Replaces three client-side searches with one server function, so every
-- picker finds players the same way.
--
-- Scopes:
--   'pool' - the organization's Player Pool: everyone connected to it (team
--            players incl. placeholders, staff, joiners), minus anyone who LEFT
--            it (they can't be put on its teams - 20261229002726).
--   'all'  - every registered player. Placeholders belong to an organization,
--            so they're only found through that organization's pool.
--
-- The text matches first name, last name or "first last"; digits also match a
-- player number (P-number or BCA). Empty text = the first 50 alphabetically.
-- Returns at most 50, sorted by last then first name.

CREATE OR REPLACE FUNCTION public.search_players(
  p_query TEXT,
  p_scope TEXT,
  p_organization_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  first_name TEXT,
  last_name TEXT,
  system_player_number INTEGER,
  bca_member_number TEXT,
  user_id UUID
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH q AS (SELECT btrim(coalesce(p_query, '')) AS t)
  SELECT m.id, m.first_name, m.last_name, m.system_player_number, m.bca_member_number, m.user_id
    FROM members m, q
   WHERE CASE p_scope
           WHEN 'pool' THEN EXISTS (
             SELECT 1 FROM player_pool_members pm
               JOIN player_pools pp ON pp.id = pm.pool_id
              WHERE pp.pool_type = 'organization'
                AND pp.owner_organization_id = p_organization_id
                AND pm.member_id = m.id
                AND NOT pm.opted_out)
           WHEN 'all' THEN m.user_id IS NOT NULL
           ELSE false
         END
     AND (q.t = ''
          OR m.first_name ILIKE '%' || q.t || '%'
          OR m.last_name ILIKE '%' || q.t || '%'
          OR (m.first_name || ' ' || m.last_name) ILIKE '%' || q.t || '%'
          OR (q.t ~ '^\d{1,9}$' AND (m.system_player_number = q.t::bigint OR m.bca_member_number = q.t)))
   ORDER BY m.last_name, m.first_name
   LIMIT 50;
$$;

REVOKE ALL ON FUNCTION public.search_players(TEXT, TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_players(TEXT, TEXT, UUID) TO authenticated;
