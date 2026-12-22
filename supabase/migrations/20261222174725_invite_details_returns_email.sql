-- Onboarding overhaul 2.1 (Ed 2026-12-22): the invite page knows who the
-- invite is for, so it can greet them and, if the one-tap sign-in link has
-- expired, send a fresh sign-in email without them typing their address.
-- get_invite_details now also returns invite_email: the address this invite
-- went to. Only someone holding the invite token (which is only in that
-- person's email) can read it. Invalid invites return NULL for it.
--
-- Same function as the live definition (20260422000013), plus the column.
-- A changed RETURNS TABLE needs DROP + CREATE.

DROP FUNCTION IF EXISTS public.get_invite_details(uuid);

CREATE FUNCTION public.get_invite_details(p_token uuid)
 RETURNS TABLE(is_valid boolean, member_id uuid, placeholder_first_name text, placeholder_last_name text, team_name text, captain_name text, expires_at timestamp with time zone, error_message text, invite_email text)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $$
DECLARE
  v_invite invite_tokens%ROWTYPE;
BEGIN
  SELECT * INTO v_invite FROM invite_tokens it WHERE it.token = p_token;

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT,
                        NULL::TEXT, NULL::TIMESTAMPTZ, 'Invalid invite link'::TEXT, NULL::TEXT;
    RETURN;
  END IF;

  IF v_invite.status = 'claimed' THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT,
                        NULL::TEXT, NULL::TIMESTAMPTZ, 'This invite has already been used'::TEXT, NULL::TEXT;
    RETURN;
  END IF;

  IF v_invite.status = 'expired' OR v_invite.expires_at < now() THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT,
                        NULL::TEXT, NULL::TIMESTAMPTZ, 'This invite has expired'::TEXT, NULL::TEXT;
    RETURN;
  END IF;

  IF v_invite.status = 'cancelled' THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT,
                        NULL::TEXT, NULL::TIMESTAMPTZ, 'This invite has been cancelled'::TEXT, NULL::TEXT;
    RETURN;
  END IF;

  IF v_invite.status = 'rejected' THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::TEXT,
                        NULL::TEXT, NULL::TIMESTAMPTZ, 'This invite was rejected'::TEXT, NULL::TEXT;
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
    v_invite.email::TEXT
  FROM members m
  LEFT JOIN teams t    ON t.id = v_invite.team_id
  LEFT JOIN members cm ON cm.id = t.captain_id
  LEFT JOIN members inv ON inv.id = v_invite.invited_by_member_id
  WHERE m.id = v_invite.member_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_invite_details(UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.get_invite_details(UUID) TO authenticated;
