---
summary: The nightly bye/forfeit settle only runs for a night once at least one real match that night was played
kind: task
added: 2026-12-28
checked: 2026-12-28
---

Ed, 2026-12-28 (middle to high priority).

Today the daily job (`sweep_auto_forfeits()`, migration
`supabase/migrations/20260611000000_auto_forfeit_sweep.sql`) settles every
bye / captainless match the morning after its night, whether or not the
league actually met. It doesn't look at the other matches that night.

That's wrong when the night didn't happen as scheduled:
- the league took the week off without changing the schedule,
- the pool hall moved them to a different night this week (Tuesday instead of
  Monday) with no schedule change,
- the first night was called off (found while building Change Start Date).

In each case the app settles the bye as if the night was played.

**The rule:** a bye (or captainless) match for a night is settled only once at
least one REAL match in that same week of that season has been played
(started or scored: `started_at` / `completed_at` set). A bye must never be
the only match settled that night. Byes and other automatic forfeits never
count as "played" for this.

Yes, we can detect it: the other matches share the bye's `season_week_id`, so
the job can check whether any of them has a start or finish time.

**Balance to hone in on together when we build it:**
- A bye shouldn't be the first match of the night settled. Should it wait for
  most or all of the night?
- But one pairing doing a makeup 3 or 4 weeks later must NOT hold up the bye.
  So "at least one real match played" is the floor; anything stricter needs a
  limit.

Related, already done on the Change Start Date branch (2026-12-28): automatic
forfeits don't lock the start date, and moving the season clears them.
