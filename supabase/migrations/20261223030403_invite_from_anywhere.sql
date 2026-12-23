-- ============================================================================
-- Onboarding 2.5 (Ed 2026-12-22): email invites from any screen.
-- ============================================================================
--
-- From a team, an invite joins the player to that team (unchanged). From
-- anywhere else (no team), it invites them to the ORGANIZATION: the email
-- says "(inviter) invited you to play with (organization)", and accepting
-- merges the placeholder (keeping their history) and puts them in that
-- organization's Player Pool so the operator can place them later.
--
-- 1. get_invite_details() also returns organization_name: the team's
--    organization, else the placeholder's own (members.organization_id).
--    Copied from the newest definition
--    (20261222174725_invite_details_returns_email.sql); only that column is new.
-- 2. add_invited_member_to_org_pool(member, organization): called by
--    claim-placeholder after a no-team invite is accepted. Puts them in the
--    organization's pool as 'invited'. If they were there already, it turns
--    "asked not to be contacted" back off and upgrades a 'previous' row
--    (accepting an invite means they want in). service_role only.
-- ============================================================================

DROP FUNCTION IF EXISTS public.get_invite_details(uuid);

CREATE FUNCTION public.get_invite_details(p_token uuid)
 RETURNS TABLE(is_valid boolean, member_id uuid, placeholder_first_name text, placeholder_last_name text, team_name text, captain_name text, expires_at timestamp with time zone, error_message text, invite_email text, organization_name text)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $$
DECLARE
  v_invite invite_tokens%ROWTYPE;
BEGIN
  SELECT * INTO v_invite FROM invite_tokens it WHERE it.token = p_token;

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT,
                        NULL::TEXT, NULL::TIMESTAMPTZ, 'Invalid invite link'::TEXT, NULL::TEXT, NULL::TEXT;
    RETURN;
  END IF;

  IF v_invite.status = 'claimed' THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT,
                        NULL::TEXT, NULL::TIMESTAMPTZ, 'This invite has already been used'::TEXT, NULL::TEXT, NULL::TEXT;
    RETURN;
  END IF;

  IF v_invite.status = 'expired' OR v_invite.expires_at < now() THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT,
                        NULL::TEXT, NULL::TIMESTAMPTZ, 'This invite has expired'::TEXT, NULL::TEXT, NULL::TEXT;
    RETURN;
  END IF;

  IF v_invite.status = 'cancelled' THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT,
                        NULL::TEXT, NULL::TIMESTAMPTZ, 'This invite has been cancelled'::TEXT, NULL::TEXT, NULL::TEXT;
    RETURN;
  END IF;

  IF v_invite.status = 'rejected' THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT,
                        NULL::TEXT, NULL::TIMESTAMPTZ, 'This invite was rejected'::TEXT, NULL::TEXT, NULL::TEXT;
    RETURN;
  END IF;

  -- LEFT JOIN teams — auto-created invites have team_id = NULL. In that
  -- case team_name comes back NULL and ClaimPlayer already handles the
  -- "fetch all teams the placeholder is on" fallback.
  -- Captain name falls back to invite.invited_by_member_id when there's
  -- no team.captain_id to resolve from.
  RETURN QUERY
  SELECT
    TRUE,
    m.id,
    m.first_name::TEXT,
    m.last_name::TEXT,
    t.team_name::TEXT,
    COALESCE(
      (cm.first_name || ' ' || cm.last_name),
      (inv.first_name || ' ' || inv.last_name)
    )::TEXT,
    v_invite.expires_at,
    NULL::TEXT,
    v_invite.email::TEXT,
    -- Invite from anywhere (2.5): with no team, the page names the organization.
    COALESCE(tl_org.organization_name, m_org.organization_name)::TEXT
  FROM members m
  LEFT JOIN teams t    ON t.id = v_invite.team_id
  LEFT JOIN members cm ON cm.id = t.captain_id
  LEFT JOIN members inv ON inv.id = v_invite.invited_by_member_id
  LEFT JOIN leagues tl ON tl.id = t.league_id
  LEFT JOIN organizations tl_org ON tl_org.id = tl.organization_id
  LEFT JOIN organizations m_org ON m_org.id = m.organization_id
  WHERE m.id = v_invite.member_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_invite_details(UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.get_invite_details(UUID) TO authenticated;


CREATE OR REPLACE FUNCTION public.add_invited_member_to_org_pool(p_member_id uuid, p_organization_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH pool AS (
    SELECT id FROM player_pools
     WHERE owner_organization_id = p_organization_id AND pool_type = 'organization'
  ), ins AS (
    INSERT INTO player_pool_members (pool_id, member_id, source)
    SELECT pool.id, p_member_id, 'invited' FROM pool
    ON CONFLICT (pool_id, member_id) DO UPDATE
      SET opted_out = false,
          source = CASE WHEN player_pool_members.source = 'previous' THEN 'invited'
                        ELSE player_pool_members.source END
    RETURNING 1
  )
  SELECT EXISTS (SELECT 1 FROM ins);
$$;

REVOKE ALL ON FUNCTION public.add_invited_member_to_org_pool(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_invited_member_to_org_pool(uuid, uuid) TO service_role;

COMMENT ON FUNCTION public.add_invited_member_to_org_pool(uuid, uuid) IS
  'Onboarding 2.5: a player who accepted a no-team (organization) invite joins that organization''s Player Pool as invited. True when the pool exists. service_role only (claim-placeholder).';
