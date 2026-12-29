---
summary: Handle teams left without a captain - message the operator to assign one, and flag them on the operator dashboard
kind: task
added: 2026-12-28
checked: 2026-12-28
---

Ed, 2026-12-28 (low priority, edge case): only the league operator assigns
captains; nobody can hand the captaincy to someone else. For now a captain
can't leave an organization's Player Pool (which would take them off their
teams) — the leave button tells them to talk to their operator.

A team can still run without a captain (lineups, scoring). A captain only adds
the ability to (1) add/remove players, (2) change the team name / venue, and
(3) the captains' chat.

To build when it matters:
- On My Teams, a captainless team gets a way to message the league operator
  asking them to assign a new captain (ideally a "priority" message — we don't
  have those yet).
- The operator dashboard lists teams without a captain as an issue to fix.
- Then captains could be allowed to leave.
