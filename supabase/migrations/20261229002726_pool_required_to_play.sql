-- Being in the organization's Player Pool is what lets you play there
-- (Ed 2026-12-28).
--
-- Ed: "there should be no way to play on a team and not be in the player pool
-- unless it is a placeholder" -- and placeholders are in it too (they're
-- players the operator needs to find, just without an account). Leaving the
-- pool means leaving the organization: you come off its current teams; past
-- seasons stay yours, but nothing new. To play there again, rejoin the pool
-- (asking to join one of its teams counts).
--
-- "Current" = the team's season is upcoming, scheduled or active (the same
-- rule as putting a pool member on a team, 20261223034255).
--
-- 1. Placeholders join the pool like registered players (and are swept in).
-- 2. Guard: a roster row on a current team is refused for someone who left
--    that organization's pool (PLAYER_LEFT_POOL). Finished seasons aren't
--    touched, so re-saving an old roster still works.
-- 3. players_who_left_pool(league, members): Edit Team asks this BEFORE it
--    saves. Its save clears the roster and re-adds everyone in separate calls,
--    so a refusal halfway through would leave the team empty; checking first
--    stops that.
-- 4. Asking to join a team puts the player back in that organization's pool.
-- 5. leave_player_pool: a captain of a current team can't leave (only the
--    operator assigns captains; for now the captain stays). Anyone else comes
--    off the organization's current teams, then is marked as left.
-- 6. get_player_pool_public: `me.current_teams` so the page can say which
--    teams leaving takes them off.
-- 7. Clean-up: anyone marked as left but still on a current team is put back
--    in the pool (never pulled off a team mid-season by a migration).
-- 8. Placeholder merges move pool rows without colliding (see section 8).

-- 1 ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.add_team_player_to_org_pool(p_member_id uuid, p_team_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  INSERT INTO player_pool_members (pool_id, member_id, source)
  SELECT pp.id, p_member_id, 'team'
    FROM teams t
    JOIN leagues l ON l.id = t.league_id
    JOIN player_pools pp ON pp.owner_organization_id = l.organization_id AND pp.pool_type = 'organization'
   WHERE t.id = p_team_id
  ON CONFLICT (pool_id, member_id) DO UPDATE
    SET source = 'team', updated_at = now()
    WHERE player_pool_members.source = 'previous';
$$;

INSERT INTO player_pool_members (pool_id, member_id, source)
SELECT DISTINCT pp.id, tp.member_id, 'team'
  FROM team_players tp
  JOIN teams t ON t.id = tp.team_id
  JOIN leagues l ON l.id = t.league_id
  JOIN player_pools pp ON pp.owner_organization_id = l.organization_id AND pp.pool_type = 'organization'
ON CONFLICT (pool_id, member_id) DO UPDATE
  SET source = 'team', updated_at = now()
  WHERE player_pool_members.source = 'previous';

-- 2 ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_team_player_must_be_in_pool()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_who text;
  v_org text;
BEGIN
  SELECT trim(concat_ws(' ', m.first_name, m.last_name)), o.organization_name
    INTO v_who, v_org
    FROM teams t
    JOIN seasons s ON s.id = t.season_id
    JOIN leagues l ON l.id = t.league_id
    JOIN organizations o ON o.id = l.organization_id
    JOIN player_pools pp ON pp.owner_organization_id = l.organization_id AND pp.pool_type = 'organization'
    JOIN player_pool_members pm ON pm.pool_id = pp.id AND pm.member_id = NEW.member_id AND pm.opted_out
    JOIN members m ON m.id = NEW.member_id
   WHERE t.id = NEW.team_id
     AND s.status IN ('upcoming', 'scheduled', 'active');

  IF v_who IS NOT NULL THEN
    RAISE EXCEPTION 'PLAYER_LEFT_POOL: % left the % Player Pool. They need to rejoin it before they can be added to a team.', v_who, v_org;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_team_players_must_be_in_pool ON public.team_players;
CREATE TRIGGER trg_team_players_must_be_in_pool
  BEFORE INSERT OR UPDATE OF member_id, team_id ON public.team_players
  FOR EACH ROW EXECUTE FUNCTION public.trg_team_player_must_be_in_pool();

-- 3 ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.players_who_left_pool(p_league_id uuid, p_member_ids uuid[])
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
           'member_id', m.id,
           'name', trim(concat_ws(' ', m.first_name, m.last_name)),
           'organization_name', o.organization_name)
         ORDER BY m.first_name, m.last_name), '[]'::jsonb)
    FROM leagues l
    JOIN organizations o ON o.id = l.organization_id
    JOIN player_pools pp ON pp.owner_organization_id = l.organization_id AND pp.pool_type = 'organization'
    JOIN player_pool_members pm ON pm.pool_id = pp.id AND pm.opted_out AND pm.member_id = ANY (p_member_ids)
    JOIN members m ON m.id = pm.member_id
   WHERE l.id = p_league_id;
$$;

REVOKE ALL ON FUNCTION public.players_who_left_pool(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.players_who_left_pool(uuid, uuid[]) TO authenticated;

-- 4 ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_join_request_rejoins_pool()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE player_pool_members pm
     SET opted_out = false, updated_at = now()
    FROM teams t
    JOIN leagues l ON l.id = t.league_id
    JOIN player_pools pp ON pp.owner_organization_id = l.organization_id AND pp.pool_type = 'organization'
   WHERE t.id = NEW.team_id
     AND pm.pool_id = pp.id
     AND pm.opted_out
     AND pm.member_id IN (SELECT id FROM members WHERE user_id = NEW.requested_by_user_id);
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_join_request_rejoins_pool ON public.team_join_requests;
CREATE TRIGGER trg_join_request_rejoins_pool
  AFTER INSERT ON public.team_join_requests
  FOR EACH ROW EXECUTE FUNCTION public.trg_join_request_rejoins_pool();

-- 5 ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.leave_player_pool(p_pool_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_me uuid := get_current_member_id();
  v_org uuid;
  v_captain_of text;
  v_removed jsonb;
BEGIN
  IF v_me IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_signed_in'); END IF;
  SELECT owner_organization_id INTO v_org FROM player_pools WHERE id = p_pool_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  -- A captain stays: only the operator assigns captains (Ed 2026-12-28).
  SELECT string_agg(t.team_name, ', ' ORDER BY t.team_name) INTO v_captain_of
    FROM team_players tp
    JOIN teams t ON t.id = tp.team_id
    JOIN seasons s ON s.id = t.season_id
    JOIN leagues l ON l.id = t.league_id
   WHERE tp.member_id = v_me
     AND (tp.is_captain OR t.captain_id = v_me)
     AND l.organization_id = v_org
     AND s.status IN ('upcoming', 'scheduled', 'active');
  IF v_captain_of IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'captain', 'teams', v_captain_of);
  END IF;

  -- Off the organization's current teams. Past seasons stay theirs.
  WITH gone AS (
    DELETE FROM team_players tp
     USING teams t, seasons s, leagues l
     WHERE tp.team_id = t.id AND s.id = t.season_id AND l.id = t.league_id
       AND tp.member_id = v_me
       AND l.organization_id = v_org
       AND s.status IN ('upcoming', 'scheduled', 'active')
    RETURNING t.team_name
  )
  SELECT coalesce(jsonb_agg(team_name ORDER BY team_name), '[]'::jsonb) INTO v_removed FROM gone;

  INSERT INTO player_pool_members AS pm (pool_id, member_id, source, opted_out)
  VALUES (p_pool_id, v_me, 'previous', true)
  ON CONFLICT (pool_id, member_id) DO UPDATE SET opted_out = true, updated_at = now();

  RETURN jsonb_build_object('ok', true, 'reason', 'left', 'removed_from', v_removed);
END;
$function$;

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
  v_current jsonb := '[]'::jsonb;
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
    -- The teams leaving would take them off (current seasons only).
    SELECT coalesce(jsonb_agg(jsonb_build_object(
             'team_name', t.team_name,
             'is_captain', tp.is_captain OR t.captain_id = v_me) ORDER BY t.team_name), '[]'::jsonb)
      INTO v_current
      FROM team_players tp
      JOIN teams t ON t.id = tp.team_id
      JOIN seasons s ON s.id = t.season_id
      JOIN leagues l ON l.id = t.league_id
     WHERE tp.member_id = v_me AND l.organization_id = v_pool.owner_organization_id
       AND s.status IN ('upcoming', 'scheduled', 'active');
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
        'share_token', CASE WHEN v_staff OR v_on_team OR v_in_pool THEN v_pool.join_token END,
        'current_teams', v_current) END
    )
    FROM organizations o WHERE o.id = v_pool.owner_organization_id
  );
END;
$function$;

-- 7 ---------------------------------------------------------------------------
UPDATE player_pool_members pm
   SET opted_out = false, updated_at = now()
  FROM player_pools pp
 WHERE pp.id = pm.pool_id
   AND pp.pool_type = 'organization'
   AND pm.opted_out
   AND EXISTS (SELECT 1 FROM team_players tp
                 JOIN teams t ON t.id = tp.team_id
                 JOIN seasons s ON s.id = t.season_id
                 JOIN leagues l ON l.id = t.league_id
                WHERE tp.member_id = pm.member_id
                  AND l.organization_id = pp.owner_organization_id
                  AND s.status IN ('upcoming', 'scheduled', 'active'));

-- 8 ---------------------------------------------------------------------------
-- Placeholder merges. Placeholders now have pool rows, and merging one into a
-- player re-pointed every row that names the placeholder - including its pool
-- rows, which broke the one-row-per-pool rule whenever the player was already
-- in that pool, failing the whole merge (and so every "replace placeholder").
-- Recreated VERBATIM from 20260529000004_approve_join_request.sql (checked
-- equal to the live body), changing ONLY: a player_pool_members block before
-- team_players (copy to the target where missing, delete the placeholder's,
-- both tracked so undo_merge_placeholder restores them), and the generic
-- re-point loop skips player_pool_members.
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

  SELECT user_id INTO v_pp_user_id FROM members WHERE id = p_placeholder_member_id;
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
