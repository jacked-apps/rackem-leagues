-- Player codes (Ed 2026-12-28): the fastest in-person way onto a team.
--
-- A registered player opens "My player code" on their profile; it shows a QR
-- code that belongs to them only while it's on screen. A captain or league
-- operator, in Edit Team, taps "Scan a player's code" and that player drops
-- straight into the roster (Save puts them on the team, like picking a name).
-- Not for taking over a placeholder: it adds the registered player as
-- themselves.
--
--   player_codes                 one live code per player (member_id is the key)
--   open_my_player_code()        makes a fresh code for the caller, replacing any
--                                old one, and returns it
--   close_my_player_code()       erases the caller's code (the page calls it
--                                when the code leaves the screen)
--   resolve_player_code(code)    who a scanned code belongs to (names + player
--                                numbers only), or {ok:false}
--
-- A code is only good for 30 minutes after it was opened. The page erases it
-- as soon as the player leaves, but a closed tab or a dead phone can't call
-- anything, so the 30 minutes is the backstop. The player never sees a timer.
--
-- RLS is ON with no policies: the table is reached only through these
-- SECURITY DEFINER functions, so nobody can list everyone's live codes.

CREATE TABLE IF NOT EXISTS public.player_codes (
  member_id  uuid PRIMARY KEY REFERENCES public.members(id) ON DELETE CASCADE,
  code       uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.player_codes ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.player_codes IS
  'Live "My player code" per player (Ed 2026-12-28). Reached only via open_my_player_code / close_my_player_code / resolve_player_code. Good for 30 minutes; erased when the player leaves the page.';

CREATE OR REPLACE FUNCTION public.open_my_player_code()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_member uuid;
  v_code   uuid;
BEGIN
  SELECT id INTO v_member FROM members WHERE user_id = auth.uid() LIMIT 1;
  IF v_member IS NULL THEN
    RAISE EXCEPTION 'PLAYER_CODE_NOT_REGISTERED: sign in and finish your profile first';
  END IF;

  -- A fresh code every time it's opened, so an old screenshot stops working.
  INSERT INTO player_codes (member_id) VALUES (v_member)
  ON CONFLICT (member_id) DO UPDATE SET code = gen_random_uuid(), created_at = now()
  RETURNING code INTO v_code;

  RETURN v_code;
END;
$$;

CREATE OR REPLACE FUNCTION public.close_my_player_code()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  DELETE FROM player_codes
   WHERE member_id IN (SELECT id FROM members WHERE user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.resolve_player_code(p_code uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_member members%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_signed_in');
  END IF;

  SELECT m.* INTO v_member
    FROM player_codes pc
    JOIN members m ON m.id = pc.member_id
   WHERE pc.code = p_code
     AND pc.created_at > now() - interval '30 minutes';

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  -- Names and player numbers only: the shape the roster editor shows.
  RETURN jsonb_build_object(
    'ok', true,
    'member', jsonb_build_object(
      'id', v_member.id,
      'first_name', v_member.first_name,
      'last_name', v_member.last_name,
      'system_player_number', v_member.system_player_number,
      'bca_member_number', v_member.bca_member_number,
      'user_id', v_member.user_id
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.open_my_player_code() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.close_my_player_code() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.resolve_player_code(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.open_my_player_code() TO authenticated;
GRANT EXECUTE ON FUNCTION public.close_my_player_code() TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_player_code(uuid) TO authenticated;
