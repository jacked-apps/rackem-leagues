-- =============================================================================
-- Player codes with a purpose + one claim at a time (Ed 2026-12-29)
-- =============================================================================
-- 1. Player codes. A player's QR code stands for that player; what it's good
--    for is its PURPOSE, and the purpose sets how long it lasts:
--      add_to_team - the player shows it to a captain or operator, who scans
--                    it from Edit Team. Lives only while it's on the player's
--                    screen (closed when they hide it or leave the page; a
--                    30-minute backstop covers a closed tab). Anyone may scan
--                    it while it's open. Each open makes a new code, so an old
--                    screenshot doesn't work.
--    (A placeholder's claim code keeps using the single-use, expiring invite
--    tokens - the /claim-player link - which already last through sign-up.)
--    Future purposes add a value to the CHECK and their own lifetime.
--
--    This replaces an unmerged draft (feat/player-code-scan,
--    20261228225146) that was only ever applied to a local database, so its
--    leftovers are dropped first.
--
-- 2. merge_placeholder_into_member_v2 locks the placeholder first, so two
--    claims of one placeholder at the same instant can't tangle. Recreated
--    VERBATIM from 20261229002726 section 8 except that one FOR UPDATE.

-- 1 ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.open_my_player_code();
DROP FUNCTION IF EXISTS public.close_my_player_code();
DROP FUNCTION IF EXISTS public.resolve_player_code(uuid);
DROP FUNCTION IF EXISTS public.open_my_player_code(text);
DROP FUNCTION IF EXISTS public.close_my_player_code(text);
DROP FUNCTION IF EXISTS public.resolve_player_code(uuid, text);
DROP TABLE IF EXISTS public.player_codes;

CREATE TABLE public.player_codes (
  member_id  uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  purpose    text NOT NULL CHECK (purpose IN ('add_to_team')),
  code       uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (member_id, purpose)
);

-- Reached only through the functions below.
ALTER TABLE public.player_codes ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.player_codes IS
  'A player''s live QR code per purpose (Ed 2026-12-29). add_to_team lives while on screen (30-minute backstop). Only via open_my_player_code / close_my_player_code / resolve_player_code.';

/** Open (or renew) the caller's code for a purpose; returns the code. */
CREATE FUNCTION public.open_my_player_code(p_purpose text DEFAULT 'add_to_team')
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
  INSERT INTO player_codes (member_id, purpose) VALUES (v_member, p_purpose)
  ON CONFLICT (member_id, purpose) DO UPDATE SET code = gen_random_uuid(), created_at = now()
  RETURNING code INTO v_code;
  RETURN v_code;
END;
$$;

/** Close the caller's code for a purpose (hide / leave the page). */
CREATE FUNCTION public.close_my_player_code(p_purpose text DEFAULT 'add_to_team')
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  DELETE FROM player_codes
   WHERE purpose = p_purpose
     AND member_id IN (SELECT id FROM members WHERE user_id = auth.uid());
$$;

/**
 * Who a scanned code stands for, if it's open and made for this purpose.
 * Returns {ok, member} or {ok:false, reason: not_signed_in | not_found}.
 * Read-only: anyone signed in may scan an open code, as often as they like.
 */
CREATE FUNCTION public.resolve_player_code(p_code uuid, p_purpose text DEFAULT 'add_to_team')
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
     AND pc.purpose = p_purpose
     AND pc.created_at > now() - interval '30 minutes';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;
  RETURN jsonb_build_object('ok', true, 'member', jsonb_build_object(
    'id', v_member.id, 'first_name', v_member.first_name, 'last_name', v_member.last_name,
    'system_player_number', v_member.system_player_number,
    'bca_member_number', v_member.bca_member_number, 'user_id', v_member.user_id));
END;
$$;

REVOKE ALL ON FUNCTION public.open_my_player_code(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.close_my_player_code(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.resolve_player_code(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.open_my_player_code(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.close_my_player_code(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_player_code(uuid, text) TO authenticated;

-- 2 ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION merge_placeholder_into_member_v2(
  p_placeholder_member_id UUID,
  p_target_member_id      UUID,
  p_actor_member_id       UUID,
  p_actor_role            TEXT,
  p_organization_id       UUID
)
RETURNS TABLE (
  success            BOOLEAN,
  archive_id         UUID,
  tables_updated     INT,
  total_rows_updated INT,
  error_message      TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_pp_user_id           UUID;
  v_target_user_id       UUID;
  v_tables_count         INT := 0;
  v_total_rows           INT := 0;
  v_row_count            INT := 0;
  v_fk_record            RECORD;
  v_tp_rec               RECORD;
  v_pool_rec              player_pool_members%ROWTYPE;
  v_new_pool_row_id       UUID;
  v_sql                  TEXT;
  v_member_snapshot      JSONB;
  v_transferred_rows     JSONB := '[]'::JSONB;
  v_affected_tables      JSONB := '{}'::JSONB;
  v_archive_id           UUID;
  v_new_tp_id            UUID;
  v_batch_rewrites       JSONB;
  v_conflict_match_ids   UUID[];
BEGIN
  IF p_actor_role NOT IN ('invite_accept', 'lo_initiated', 'captain_approve') THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, 0, 0,
      format('Invalid actor_role %L; must be invite_accept, lo_initiated, or captain_approve', p_actor_role)::TEXT;
    RETURN;
  END IF;

  -- Lock the placeholder (20261229194634): two claims of the same placeholder
  -- at once take turns here. The second waits for the first, then finds the
  -- placeholder gone (merged) and stops with "not found"; if the first
  -- failed, the placeholder is still here and the second goes through.
  SELECT user_id INTO v_pp_user_id FROM members WHERE id = p_placeholder_member_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, 0, 0, 'Placeholder member not found'::TEXT;
    RETURN;
  END IF;
  IF v_pp_user_id IS NOT NULL THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, 0, 0,
      'Source member is not a placeholder (already has user_id)'::TEXT;
    RETURN;
  END IF;

  SELECT user_id INTO v_target_user_id FROM members WHERE id = p_target_member_id;
  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, 0, 0, 'Target member not found'::TEXT;
    RETURN;
  END IF;
  IF v_target_user_id IS NULL THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, 0, 0,
      'Target member is not registered (no user_id)'::TEXT;
    RETURN;
  END IF;

  IF p_placeholder_member_id = p_target_member_id THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, 0, 0, 'Cannot merge member into itself'::TEXT;
    RETURN;
  END IF;

  -- Org-scope: accept either members.organization_id (placeholder
  -- attributed to this org by the creation trigger) OR a team-chain
  -- match (placeholder is on a team in this org).
  IF NOT EXISTS (
       SELECT 1 FROM members
       WHERE id = p_placeholder_member_id
         AND organization_id = p_organization_id
     )
     AND NOT EXISTS (
       SELECT 1
       FROM team_players tp
       JOIN teams     t ON t.id = tp.team_id
       JOIN seasons   s ON s.id = t.season_id
       JOIN leagues   l ON l.id = s.league_id
       WHERE tp.member_id = p_placeholder_member_id
         AND l.organization_id = p_organization_id
     ) THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, 0, 0,
      format('Placeholder %s is not in organization %s',
             p_placeholder_member_id, p_organization_id)::TEXT;
    RETURN;
  END IF;

  -- Same-match collision detection
  SELECT array_agg(DISTINCT ml_p.match_id)
  INTO v_conflict_match_ids
  FROM match_lineups ml_p
  JOIN match_lineups ml_t ON ml_t.match_id = ml_p.match_id
  WHERE (ml_p.player1_id = p_placeholder_member_id OR ml_p.player2_id = p_placeholder_member_id
         OR ml_p.player3_id = p_placeholder_member_id OR ml_p.player4_id = p_placeholder_member_id
         OR ml_p.player5_id = p_placeholder_member_id)
    AND (ml_t.player1_id = p_target_member_id OR ml_t.player2_id = p_target_member_id
         OR ml_t.player3_id = p_target_member_id OR ml_t.player4_id = p_target_member_id
         OR ml_t.player5_id = p_target_member_id);

  IF v_conflict_match_ids IS NOT NULL AND array_length(v_conflict_match_ids, 1) > 0 THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, 0, 0,
      format('merge_would_create_duplicate_in_match: match_ids=%s',
             v_conflict_match_ids::TEXT)::TEXT;
    RETURN;
  END IF;

  -- Snapshot
  SELECT to_jsonb(m.*) INTO v_member_snapshot FROM members m WHERE id = p_placeholder_member_id;

  -- player_pool_members (20261229002726): placeholders are in their
  -- organization's Player Pool now. A member has one row per pool, so the
  -- generic re-point below would collide when the target is already in that
  -- pool. Move each row by hand instead: give the target a copy where they
  -- have none, then delete the placeholder's (both tracked for undo). This
  -- runs BEFORE team_players so undo re-inserts these rows first (the
  -- team_players trigger then finds them already there).
  FOR v_pool_rec IN
    SELECT pm.* FROM player_pool_members pm WHERE pm.member_id = p_placeholder_member_id
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM player_pool_members
      WHERE pool_id = v_pool_rec.pool_id AND member_id = p_target_member_id
    ) THEN
      INSERT INTO player_pool_members (pool_id, member_id, source, owner_note, hidden, hidden_at, created_at)
      VALUES (v_pool_rec.pool_id, p_target_member_id, v_pool_rec.source, v_pool_rec.owner_note,
              v_pool_rec.hidden, v_pool_rec.hidden_at, v_pool_rec.created_at)
      RETURNING id INTO v_new_pool_row_id;
      v_transferred_rows := v_transferred_rows || jsonb_build_object(
        't', 'player_pool_members', 'id', v_new_pool_row_id, 'op', 'inserted_for_target'
      );
      v_total_rows := v_total_rows + 1;
    END IF;
    v_transferred_rows := v_transferred_rows || jsonb_build_object(
      't', 'player_pool_members', 'row_data', to_jsonb(v_pool_rec), 'op', 'deleted_for_placeholder'
    );
  END LOOP;
  DELETE FROM player_pool_members WHERE member_id = p_placeholder_member_id;
  GET DIAGNOSTICS v_row_count = ROW_COUNT;
  v_total_rows := v_total_rows + v_row_count;
  IF v_row_count > 0 THEN
    v_tables_count := v_tables_count + 1;
    v_affected_tables := v_affected_tables || jsonb_build_object('player_pool_members', v_row_count);
  END IF;

  -- team_players: copy + delete (track both for undo)
  FOR v_tp_rec IN
    SELECT tp.* FROM team_players tp WHERE tp.member_id = p_placeholder_member_id
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM team_players
      WHERE team_id = v_tp_rec.team_id
        AND season_id = v_tp_rec.season_id
        AND member_id = p_target_member_id
    ) THEN
      INSERT INTO team_players (
        member_id, team_id, season_id, is_captain, individual_wins,
        individual_losses, skill_level, status, joined_at
      )
      VALUES (
        p_target_member_id, v_tp_rec.team_id, v_tp_rec.season_id, v_tp_rec.is_captain,
        v_tp_rec.individual_wins, v_tp_rec.individual_losses, v_tp_rec.skill_level,
        v_tp_rec.status, v_tp_rec.joined_at
      )
      RETURNING id INTO v_new_tp_id;

      v_transferred_rows := v_transferred_rows || jsonb_build_object(
        't', 'team_players', 'id', v_new_tp_id, 'op', 'inserted_for_target'
      );
      v_total_rows := v_total_rows + 1;
    END IF;

    v_transferred_rows := v_transferred_rows || jsonb_build_object(
      't', 'team_players', 'row_data', to_jsonb(v_tp_rec), 'op', 'deleted_for_placeholder'
    );
  END LOOP;

  DELETE FROM team_players WHERE member_id = p_placeholder_member_id;
  GET DIAGNOSTICS v_row_count = ROW_COUNT;
  v_total_rows := v_total_rows + v_row_count;
  IF v_row_count > 0 THEN
    v_tables_count := v_tables_count + 1;
    v_affected_tables := v_affected_tables || jsonb_build_object('team_players', v_row_count);
  END IF;

  -- Schema-aware FK loop
  FOR v_fk_record IN
    SELECT tc.table_schema, tc.table_name, kcu.column_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage ccu
      ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND ccu.table_name = 'members'
      AND ccu.column_name = 'id'
      AND tc.table_schema = 'public'
      AND tc.table_name != 'team_players'
      AND tc.table_name != 'player_pool_members'
      AND NOT (tc.table_name = 'invite_tokens' AND kcu.column_name = 'member_id')
      AND NOT (tc.table_name = 'archived_placeholders')
      AND NOT (tc.table_name = 'placeholder_audit_log')
      AND EXISTS (
        SELECT 1 FROM information_schema.columns col
        WHERE col.table_schema = tc.table_schema
          AND col.table_name   = tc.table_name
          AND col.column_name  = 'id'
      )
  LOOP
    v_sql := format(
      'SELECT jsonb_agg(jsonb_build_object(''t'', %L, ''id'', id, ''c'', %L, ''op'', ''rewritten''))
       FROM %I.%I WHERE %I = $1',
      v_fk_record.table_name,
      v_fk_record.column_name,
      v_fk_record.table_schema,
      v_fk_record.table_name,
      v_fk_record.column_name
    );
    EXECUTE v_sql INTO v_batch_rewrites USING p_placeholder_member_id;

    IF v_batch_rewrites IS NOT NULL THEN
      v_transferred_rows := v_transferred_rows || v_batch_rewrites;
    END IF;

    v_sql := format(
      'UPDATE %I.%I SET %I = $1 WHERE %I = $2',
      v_fk_record.table_schema, v_fk_record.table_name,
      v_fk_record.column_name, v_fk_record.column_name
    );
    EXECUTE v_sql USING p_target_member_id, p_placeholder_member_id;
    GET DIAGNOSTICS v_row_count = ROW_COUNT;
    v_total_rows := v_total_rows + v_row_count;
    IF v_row_count > 0 THEN
      v_tables_count := v_tables_count + 1;
      v_affected_tables := v_affected_tables || jsonb_build_object(
        v_fk_record.table_name || '.' || v_fk_record.column_name, v_row_count
      );
    END IF;
  END LOOP;

  -- invite_tokens: mark claimed
  UPDATE invite_tokens
  SET status = 'claimed', claimed_by_user_id = v_target_user_id, claimed_at = now()
  WHERE member_id = p_placeholder_member_id AND status = 'pending';

  -- Archive
  INSERT INTO archived_placeholders (
    placeholder_member_id, target_member_id, organization_id,
    actor_member_id, actor_role,
    member_snapshot, transferred_rows
  ) VALUES (
    p_placeholder_member_id, p_target_member_id, p_organization_id,
    p_actor_member_id, p_actor_role,
    v_member_snapshot, v_transferred_rows
  )
  RETURNING id INTO v_archive_id;

  -- Delete placeholder
  DELETE FROM members WHERE id = p_placeholder_member_id;

  -- Audit
  INSERT INTO placeholder_audit_log (
    action, actor_member_id, placeholder_member_id, target_member_id,
    organization_id, archive_id, affected_tables
  ) VALUES (
    'merge', p_actor_member_id, p_placeholder_member_id, p_target_member_id,
    p_organization_id, v_archive_id, v_affected_tables
  );

  RETURN QUERY SELECT TRUE, v_archive_id, v_tables_count, v_total_rows, NULL::TEXT;

EXCEPTION
  WHEN foreign_key_violation THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, v_tables_count, v_total_rows,
      ('FK violation — table still references placeholder: ' || SQLERRM)::TEXT;
  WHEN OTHERS THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, v_tables_count, v_total_rows, SQLERRM::TEXT;
END;
$$;
