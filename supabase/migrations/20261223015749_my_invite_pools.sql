-- ============================================================================
-- Invite a Friend (Ed 2026-12-22): "it should be stupid easy to get into a
-- player pool." Every player gets an Invite a Friend page listing each
-- organization they belong to, with that organization's Player Pool link,
-- QR code and Share button. A registered friend taps Join; a new one enters
-- their email and the 6-digit code, then they're in.
--
-- get_my_invite_pools() returns, for the signed-in player, one row per
-- organization they belong to: they're on its staff, OR in its Player Pool
-- (and haven't asked not to be contacted), OR on a team in one of its
-- leagues. Each row has the pool's join_token, because the link
-- (/pool/join/<token>) has to work for a closed pool too: closed means hidden
-- from search, and "only people with the link can join" now includes links
-- shared by the organization's own players.
--
-- SECURITY DEFINER, scoped to auth.uid(): a caller only ever gets the
-- organizations they belong to.
-- ============================================================================

CREATE OR REPLACE FUNCTION "public"."get_my_invite_pools"()
RETURNS TABLE (
  "pool_id"           "uuid",
  "organization_id"   "uuid",
  "organization_name" "text",
  "join_token"        "uuid"
)
LANGUAGE "sql"
STABLE
SECURITY DEFINER
SET "search_path" = "public"
AS $$
  WITH me AS (
    SELECT m.id FROM members m WHERE m.user_id = auth.uid() LIMIT 1
  ),
  my_orgs AS (
    SELECT os.organization_id FROM organization_staff os, me WHERE os.member_id = me.id
    UNION
    SELECT pp.owner_organization_id
      FROM player_pool_members pm
      JOIN player_pools pp ON pp.id = pm.pool_id, me
     WHERE pm.member_id = me.id AND NOT pm.opted_out AND pp.pool_type = 'organization'
    UNION
    SELECT l.organization_id
      FROM team_players tp
      JOIN teams t ON t.id = tp.team_id
      JOIN leagues l ON l.id = t.league_id, me
     WHERE tp.member_id = me.id
  )
  SELECT p.id, o.id, o.organization_name, p.join_token
    FROM my_orgs mo
    JOIN organizations o ON o.id = mo.organization_id
    JOIN player_pools p ON p.owner_organization_id = o.id AND p.pool_type = 'organization'
   ORDER BY o.organization_name;
$$;

REVOKE ALL ON FUNCTION "public"."get_my_invite_pools"() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION "public"."get_my_invite_pools"() TO "authenticated";

COMMENT ON FUNCTION "public"."get_my_invite_pools"() IS
  'Invite a Friend: the organizations the signed-in player belongs to (staff, in the Player Pool and not opted out, or on a team in its leagues), each with its Player Pool join link token.';
