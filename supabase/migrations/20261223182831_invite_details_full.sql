-- ============================================================================
-- Invite landing page shows the whole invite (Ed 2026-12-23, testing on
-- staging): "Hi Dennis. Ed Poplet invited you to join Mikey's Mayhem out of
-- {venue} in {city, state}. It's for the upcoming {season} in {organization}.
-- Please confirm you are Dennis "{nickname}" Wable."
--
-- get_invite_details gains: placeholder_nickname, venue_name, venue_city,
-- venue_state (the team's home venue), season_name, league_name. Everything
-- else is unchanged from 20261223030403_invite_from_anywhere.sql (the newest
-- definition); the invalid-invite branches are folded into one return.
-- Still readable signed out (anon), like before: the page needs it before
-- sign-in, and it shows only what the invite's own email already says plus
-- where and when the team plays.
-- ============================================================================

DROP FUNCTION IF EXISTS public.get_invite_details(uuid);

CREATE FUNCTION public.get_invite_details(p_token uuid)
RETURNS TABLE(
  is_valid boolean, member_id uuid, placeholder_first_name text, placeholder_last_name text,
  team_name text, captain_name text, expires_at timestamptz, error_message text,
  invite_email text, organization_name text,
  placeholder_nickname text, venue_name text, venue_city text, venue_state text,
  season_name text, league_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invite invite_tokens%ROWTYPE;
  v_error text;
BEGIN
  SELECT * INTO v_invite FROM invite_tokens it WHERE it.token = p_token;

  IF NOT FOUND THEN
    v_error := 'Invalid invite link';
  ELSIF v_invite.status = 'claimed' THEN
    v_error := 'This invite has already been used';
  ELSIF v_invite.status = 'expired' OR v_invite.expires_at < now() THEN
    v_error := 'This invite has expired';
  ELSIF v_invite.status = 'cancelled' THEN
    v_error := 'This invite has been cancelled';
  ELSIF v_invite.status = 'rejected' THEN
    v_error := 'This invite was rejected';
  END IF;

  IF v_error IS NOT NULL THEN
    RETURN QUERY SELECT FALSE, NULL::uuid, NULL::text, NULL::text, NULL::text, NULL::text,
                        NULL::timestamptz, v_error, NULL::text, NULL::text,
                        NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text;
    RETURN;
  END IF;

  -- LEFT JOINs: an invite with no team (to the organization, 2.5) has no
  -- team, venue, season or league; those come back NULL.
  RETURN QUERY
  SELECT
    TRUE,
    m.id,
    m.first_name::text,
    m.last_name::text,
    t.team_name::text,
    COALESCE((cm.first_name || ' ' || cm.last_name), (inv.first_name || ' ' || inv.last_name))::text,
    v_invite.expires_at,
    NULL::text,
    v_invite.email::text,
    COALESCE(tl_org.organization_name, m_org.organization_name)::text,
    NULLIF(trim(m.nickname), '')::text,
    v.name::text,
    v.city::text,
    v.state::text,
    s.season_name::text,
    CASE WHEN tl.id IS NULL THEN NULL ELSE league_display_name(tl.id) END::text
  FROM members m
  LEFT JOIN teams t    ON t.id = v_invite.team_id
  LEFT JOIN members cm ON cm.id = t.captain_id
  LEFT JOIN members inv ON inv.id = v_invite.invited_by_member_id
  LEFT JOIN leagues tl ON tl.id = t.league_id
  LEFT JOIN organizations tl_org ON tl_org.id = tl.organization_id
  LEFT JOIN organizations m_org ON m_org.id = m.organization_id
  LEFT JOIN venues v ON v.id = t.home_venue_id
  LEFT JOIN seasons s ON s.id = t.season_id
  WHERE m.id = v_invite.member_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_invite_details(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.get_invite_details(uuid) TO authenticated;

-- ============================================================================
-- reject_invite_as_me(token): "This isn't me" from the landing page, before
-- the person is signed in on their device. The page proves they own the
-- invited email by using the email's one-time key on a throwaway session
-- (src/api/mutations/declineInviteFromEmail.ts), then calls this. Same rule
-- as the reject-invite edge function: the caller's email must be the invite's
-- email, and only a pending invite can be declined. The sender then sees
-- Declined on the player.
-- Returns { ok, reason }: declined | not_signed_in | not_found | wrong_email |
-- not_pending.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.reject_invite_as_me(p_token uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text := lower(nullif(auth.jwt() ->> 'email', ''));
  v_invite invite_tokens%ROWTYPE;
BEGIN
  IF v_email IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_signed_in');
  END IF;
  SELECT * INTO v_invite FROM invite_tokens WHERE token = p_token;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;
  IF lower(v_invite.email) IS DISTINCT FROM v_email THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'wrong_email');
  END IF;
  UPDATE invite_tokens SET status = 'rejected' WHERE id = v_invite.id AND status = 'pending';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_pending');
  END IF;
  RETURN jsonb_build_object('ok', true, 'reason', 'declined');
END;
$$;

REVOKE ALL ON FUNCTION public.reject_invite_as_me(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_invite_as_me(uuid) TO authenticated;

-- ============================================================================
-- placeholder_games_by_league(member): how many games a placeholder has
-- played, per league, for the claim screen ("Dennis has played 23 games in
-- Tuesday 8-Ball"; Ed 2026-12-23: "has played games" said nothing). A game
-- counts the way stats count it: the match is completed and confirmed by both
-- teams, and it isn't a tiebreaker.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.placeholder_games_by_league(p_member_id uuid)
RETURNS TABLE (league_name text, games integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT league_display_name(s.league_id)::text, count(*)::int
    FROM match_games g
    JOIN matches mt ON mt.id = g.match_id
    JOIN seasons s ON s.id = mt.season_id
   WHERE (g.home_player_id = p_member_id OR g.away_player_id = p_member_id)
     AND mt.status = 'completed'
     AND mt.home_team_verified_by IS NOT NULL
     AND mt.away_team_verified_by IS NOT NULL
     AND g.is_tiebreaker = false
   GROUP BY s.league_id
   ORDER BY count(*) DESC, 1;
$$;

REVOKE ALL ON FUNCTION public.placeholder_games_by_league(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.placeholder_games_by_league(uuid) TO authenticated;
