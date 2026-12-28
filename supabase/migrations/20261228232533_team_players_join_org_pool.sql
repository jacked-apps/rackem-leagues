-- Team players are in their organization's Player Pool (Ed 2026-12-28).
--
-- Ed: "any time I get added to a team I should also be added to the pool",
-- and the organization's page should KNOW a player who plays there (or runs
-- it) instead of offering "Add me to the pool". Older, "unlisted" players
-- (on a team but never in the pool) are swept in once.
--
-- 1. New pool source 'team': added because they play on one of the
--    organization's teams.
-- 2. add_team_player_to_org_pool(member, team): puts a REGISTERED player in the
--    team's organization pool. Never touches someone who removed themselves
--    (opted_out) or whom the operator hid; a 'previous' row (kept only for an
--    operator's hide or note) becomes 'team'. Placeholders are skipped: they
--    join when they register (trigger 4).
-- 3. Trigger on team_players: on a new roster row, or a row moved to another
--    player or team (placeholder merges move rows this way).
-- 4. Trigger on members: when a placeholder becomes a registered player
--    (user_id set), for each team they're on.
-- 5. One-time sweep of everyone already on a team.
-- 6. get_player_pool_public: `me` now says whether the caller belongs
--    (plays on any of its teams, or is its staff) and, for someone who
--    belongs or is in the pool, gives the pool's share token so the page can
--    show the QR code and link for friends. Staff can always open the page.

-- 1 ---------------------------------------------------------------------------
ALTER TABLE public.player_pool_members DROP CONSTRAINT player_pool_members_source_check;
ALTER TABLE public.player_pool_members ADD CONSTRAINT player_pool_members_source_check
  CHECK (source = ANY (ARRAY['prospect'::text, 'invited'::text, 'previous'::text, 'team'::text]));

-- 2 ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.add_team_player_to_org_pool(p_member_id uuid, p_team_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  INSERT INTO player_pool_members (pool_id, member_id, source)
  SELECT pp.id, m.id, 'team'
    FROM teams t
    JOIN leagues l ON l.id = t.league_id
    JOIN player_pools pp ON pp.owner_organization_id = l.organization_id AND pp.pool_type = 'organization'
    JOIN members m ON m.id = p_member_id AND m.user_id IS NOT NULL
   WHERE t.id = p_team_id
  ON CONFLICT (pool_id, member_id) DO UPDATE
    SET source = 'team', updated_at = now()
    WHERE player_pool_members.source = 'previous';
$$;

REVOKE ALL ON FUNCTION public.add_team_player_to_org_pool(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- 3 ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_team_player_to_org_pool()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  PERFORM add_team_player_to_org_pool(NEW.member_id, NEW.team_id);
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_team_players_to_org_pool ON public.team_players;
CREATE TRIGGER trg_team_players_to_org_pool
  AFTER INSERT OR UPDATE OF member_id, team_id ON public.team_players
  FOR EACH ROW EXECUTE FUNCTION public.trg_team_player_to_org_pool();

-- 4 ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_registered_member_to_org_pools()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_team uuid;
BEGIN
  FOR v_team IN SELECT DISTINCT team_id FROM team_players WHERE member_id = NEW.id LOOP
    PERFORM add_team_player_to_org_pool(NEW.id, v_team);
  END LOOP;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_members_registered_to_org_pools ON public.members;
CREATE TRIGGER trg_members_registered_to_org_pools
  AFTER UPDATE OF user_id ON public.members
  FOR EACH ROW
  WHEN (OLD.user_id IS NULL AND NEW.user_id IS NOT NULL)
  EXECUTE FUNCTION public.trg_registered_member_to_org_pools();

-- 5 ---------------------------------------------------------------------------
INSERT INTO player_pool_members (pool_id, member_id, source)
SELECT DISTINCT pp.id, m.id, 'team'
  FROM team_players tp
  JOIN members m ON m.id = tp.member_id AND m.user_id IS NOT NULL
  JOIN teams t ON t.id = tp.team_id
  JOIN leagues l ON l.id = t.league_id
  JOIN player_pools pp ON pp.owner_organization_id = l.organization_id AND pp.pool_type = 'organization'
ON CONFLICT (pool_id, member_id) DO UPDATE
  SET source = 'team', updated_at = now()
  WHERE player_pool_members.source = 'previous';

-- 6 ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_player_pool_public(p_pool_id uuid DEFAULT NULL::uuid, p_token uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_pool player_pools;
  v_me uuid := get_current_member_id();
  v_mine player_pool_members;
  v_staff boolean := false;
  v_on_team boolean := false;
  v_in_pool boolean := false;
BEGIN
  SELECT * INTO v_pool FROM player_pools
  WHERE pool_type = 'organization'
    AND ((p_token IS NOT NULL AND join_token = p_token)
      OR (p_token IS NULL AND id = p_pool_id AND (is_open
        OR EXISTS (
            -- Someone in the pool can always reach the page, e.g. to leave
            -- after the league operator closed it.
            SELECT 1 FROM player_pool_members pm
            WHERE pm.pool_id = player_pools.id AND pm.member_id = v_me
              AND pm.source <> 'previous' AND NOT pm.opted_out)
        OR EXISTS (
            -- So can the organization's own staff.
            SELECT 1 FROM organization_staff os
            WHERE os.organization_id = player_pools.owner_organization_id AND os.member_id = v_me))));
  IF v_pool.id IS NULL THEN RETURN jsonb_build_object('found', false); END IF;

  IF v_me IS NOT NULL THEN
    SELECT * INTO v_mine FROM player_pool_members WHERE pool_id = v_pool.id AND member_id = v_me;
    v_staff := EXISTS (SELECT 1 FROM organization_staff os
                        WHERE os.organization_id = v_pool.owner_organization_id AND os.member_id = v_me);
    v_on_team := EXISTS (SELECT 1 FROM team_players tp
                           JOIN teams t ON t.id = tp.team_id
                           JOIN leagues l ON l.id = t.league_id
                          WHERE tp.member_id = v_me AND l.organization_id = v_pool.owner_organization_id);
    v_in_pool := v_mine.id IS NOT NULL AND v_mine.source <> 'previous' AND NOT v_mine.opted_out;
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
      'me', CASE WHEN v_mine.id IS NULL AND NOT v_staff AND NOT v_on_team THEN NULL ELSE jsonb_build_object(
        'opted_out', coalesce(v_mine.opted_out, false),
        'in_pool', v_in_pool,
        -- Plays on one of its teams (any season) or is its staff.
        'belongs', v_staff OR v_on_team,
        'is_staff', v_staff,
        'hello_sent', v_mine.hello_sent_at IS NOT NULL,
        'hello_conversation_id', v_mine.hello_conversation_id,
        -- The pool's link, for the "invite your friends" QR code and link.
        'share_token', CASE WHEN v_staff OR v_on_team OR v_in_pool THEN v_pool.join_token END) END
    )
    FROM organizations o WHERE o.id = v_pool.owner_organization_id
  );
END;
$function$;
