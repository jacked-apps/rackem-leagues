---
summary: Make Insert / Remove Week Off and Revert all-or-nothing, like Change Start Date
kind: task
added: 2026-12-28
checked: 2026-12-28
---

Ed, 2026-12-28: schedule changes must be all or nothing, with explicit reasons
(at least behind the scenes) for where and why a failure happened.

Change Start Date now does every write in one database function
(`change_season_start_date`, migration 20261228192021): it locks the season,
re-checks for played games, refuses an out-of-date plan, and on any failure
rolls everything back and reports the step plus the database's reason
(error code SCH-02).

The week-off tools still write one row at a time from the browser:
`applyBlackoutReflow` and `restoreScheduleSnapshot` in
`src/utils/scheduleReflowApply.ts` (used by SeasonScheduleManager's Insert
Week Off, Remove Week Off and Revert). If the browser closes or the connection
drops partway, weeks can be left on a placeholder date in the year 2999, or
half moved. Two people editing the same season at once can also collide.

Do the same thing: the app works out the plan (unchanged), one database
function applies it in a single transaction with step-named errors, plus a
SCH error code for the operator's Copy button.
