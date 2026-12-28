-- ============================================================================
-- change_season_start_date — move a season to a new first night, ALL OR NOTHING
-- ============================================================================
--
-- Operators move a season's start date from its Schedule page (Change Start
-- Date). The app works out the new date of every week (pure TypeScript,
-- src/utils/seasonStartChange.ts) and hands that plan to this function, which
-- does every write inside ONE transaction:
--
--   1. lock the season row (two people moving the same season wait in line)
--   2. refuse if the schedule changed since the plan was made (first night moved)
--   3. refuse if any game was really played (started, scored, awaiting
--      verification, or forfeited by hand). Matches the daily auto-forfeit sweep
--      settled (status 'completed' with no start or finish time) do NOT count.
--   4. refuse if any week in the plan isn't one of this season's weeks
--   5. delete holidays that now fall outside the season
--   6. park the moving weeks on far-future dates, then land them on their new
--      dates (two passes so UNIQUE(season_id, scheduled_date) never trips)
--   7. set seasons.start_date / end_date
--   8. clear the sweep's automatic forfeits (those nights never happened)
--   9. move leagues.league_start_date if it was this season's start
--
-- If ANY step fails, nothing is changed: the whole call rolls back.
--
-- Errors are explicit, for the app and for whoever reads the log:
--   * Expected refusals raise a message starting with a tag the app turns
--     into a plain sentence:
--       START_SEASON_NOT_FOUND, START_SCHEDULE_CHANGED, START_GAMES_PLAYED,
--       START_WEEK_NOT_IN_SEASON
--   * Anything unexpected raises START_STEP_FAILED with the step it was on and
--     Postgres's own reason in DETAIL, e.g.
--       DETAIL: step=landing week dates; sqlstate=23505; error=duplicate key ...
--
-- Matchups are never re-paired: week rows keep their ids, matches stay bound.
-- ============================================================================

create or replace function public.change_season_start_date(
  p_season_id uuid,
  p_expected_start date,
  p_new_start date,
  p_new_end date,
  p_delete_week_ids uuid[],
  p_date_updates jsonb
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_step text := 'locking the season';
  v_old_start date;
  v_league_id uuid;
  v_current_first date;
  v_bad_ids uuid[];
  v_deleted integer := 0;
  v_moved integer := 0;
  v_cleared integer := 0;
begin
  -- 1. Lock the season so a second move waits until this one finishes.
  select s.start_date, s.league_id
    into v_old_start, v_league_id
    from seasons s
   where s.id = p_season_id
   for update;
  if not found then
    raise exception 'START_SEASON_NOT_FOUND: season % does not exist', p_season_id;
  end if;

  -- 2. The plan was made from the schedule as it was when the window opened.
  v_step := 'checking the schedule is unchanged';
  select min(w.scheduled_date) into v_current_first
    from season_weeks w where w.season_id = p_season_id;
  if v_current_first is distinct from p_expected_start then
    raise exception 'START_SCHEDULE_CHANGED: expected first night %, found %',
      p_expected_start, v_current_first;
  end if;

  -- 3. Real play locks the start date (same rule as seasonHasPlay in the app).
  v_step := 'checking for played games';
  if exists (
    select 1 from matches m
     where m.season_id = p_season_id
       and (m.started_at is not null
            or m.completed_at is not null
            or m.status in ('in_progress', 'awaiting_verification', 'forfeited'))
  ) then
    raise exception 'START_GAMES_PLAYED: season % has played games', p_season_id;
  end if;

  -- 4. Every week the plan touches must belong to this season.
  v_step := 'checking the planned weeks';
  select array_agg(x.id) into v_bad_ids
    from (
      select unnest(coalesce(p_delete_week_ids, '{}'::uuid[])) as id
      union
      select (u->>'id')::uuid from jsonb_array_elements(coalesce(p_date_updates, '[]'::jsonb)) u
    ) x
   where not exists (
     select 1 from season_weeks w where w.id = x.id and w.season_id = p_season_id
   );
  if v_bad_ids is not null then
    raise exception 'START_WEEK_NOT_IN_SEASON: weeks % are not in season %', v_bad_ids, p_season_id;
  end if;

  -- 5. Holidays that now fall outside the season.
  v_step := 'removing weeks off outside the season';
  delete from season_weeks w
   where w.season_id = p_season_id
     and w.id = any(coalesce(p_delete_week_ids, '{}'::uuid[]));
  get diagnostics v_deleted = row_count;

  -- 6a. Park every moving week on its own far-future date.
  v_step := 'parking weeks on temporary dates';
  update season_weeks w
     set scheduled_date = date '2999-01-01' + (u.ord::int - 1)
    from jsonb_array_elements(coalesce(p_date_updates, '[]'::jsonb)) with ordinality as u(val, ord)
   where w.id = (u.val->>'id')::uuid
     and w.season_id = p_season_id;

  -- 6b. Land each week on its new date.
  v_step := 'landing week dates';
  update season_weeks w
     set scheduled_date = (u->>'date')::date
    from jsonb_array_elements(coalesce(p_date_updates, '[]'::jsonb)) u
   where w.id = (u->>'id')::uuid
     and w.season_id = p_season_id;
  get diagnostics v_moved = row_count;

  -- 7. Season dates.
  v_step := 'updating the season dates';
  update seasons set start_date = p_new_start, end_date = p_new_end where id = p_season_id;

  -- 8. The sweep's automatic forfeits were for nights that never happened.
  v_step := 'clearing automatic forfeits';
  update matches
     set status = 'scheduled', winner_team_id = null
   where season_id = p_season_id
     and status = 'completed'
     and started_at is null
     and completed_at is null;
  get diagnostics v_cleared = row_count;

  -- 9. The league's "Started" date follows its season's start.
  v_step := 'updating the league start date';
  update leagues
     set league_start_date = p_new_start
   where id = v_league_id
     and league_start_date = v_old_start;

  return jsonb_build_object(
    'new_start', p_new_start,
    'new_end', p_new_end,
    'weeks_moved', v_moved,
    'weeks_removed', v_deleted,
    'forfeits_cleared', v_cleared
  );
exception
  when others then
    -- Our own tagged refusals pass through untouched.
    if sqlerrm like 'START\_%' then
      raise;
    end if;
    -- Anything else: say which step and why. Everything above is rolled back.
    raise exception 'START_STEP_FAILED: failed while %', v_step
      using detail = format('step=%s; sqlstate=%s; error=%s', v_step, sqlstate, sqlerrm);
end;
$$;

comment on function public.change_season_start_date(uuid, date, date, date, uuid[], jsonb) is
'Change Start Date: applies a start-date move plan in one transaction (all or nothing). '
'Refusals: START_SEASON_NOT_FOUND, START_SCHEDULE_CHANGED, START_GAMES_PLAYED, '
'START_WEEK_NOT_IN_SEASON. Unexpected failures: START_STEP_FAILED with the step in DETAIL.';

grant execute on function public.change_season_start_date(uuid, date, date, date, uuid[], jsonb) to authenticated;
