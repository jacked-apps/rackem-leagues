-- =============================================================================
-- Player Pool: "most active organizations" for Find a League (Ed, 2026-12-08)
-- =============================================================================
-- Find a League used to open on an empty search box with nothing to go on.
-- This lists up to 10 open organization pools before anything is typed,
-- busiest first, so a new player has somewhere to start.
--
-- "Busiest" = number of leagues with status 'active', the same definition the
-- organization page (get_player_pool_public) uses for its Leagues list.
-- Organizations with no active league still appear (after the busy ones) so
-- the list isn't empty while there are only a few organizations; ties sort by
-- name so the order is stable.
--
-- Closed pools are left out, exactly like search: closing means "only people
-- with my link".
--
-- Public (anon) like search_player_pools: names, cities and a count only.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.top_player_pools()
RETURNS TABLE (pool_id uuid, owner_name text, city text, state text, league_count integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, o.organization_name::text, o.organization_city::text, o.organization_state::text,
         (SELECT count(*)::integer FROM leagues l
           WHERE l.organization_id = o.id AND l.status = 'active') AS league_count
  FROM player_pools p
  JOIN organizations o ON o.id = p.owner_organization_id
  WHERE p.pool_type = 'organization' AND p.is_open
  ORDER BY league_count DESC, o.organization_name
  LIMIT 10;
$$;

GRANT EXECUTE ON FUNCTION public.top_player_pools() TO anon, authenticated;
