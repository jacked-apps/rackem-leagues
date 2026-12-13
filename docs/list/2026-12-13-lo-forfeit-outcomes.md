---
summary: Let the league operator settle any match by forfeit - one team, both teams, or no winner
kind: task
added: 2026-12-13
checked: 2026-12-13
---

Ed (2026-12-13), high priority. A league operator needs to take a match,
especially one that was never played or is a makeup, and settle it without
scoring it game by game:

- forfeit to one team (the other gets the default win),
- forfeit both teams,
- no winner,
- other default outcomes as needed.

Manual scoring covers part of this today; this adds the default forfeit
outcomes to it.

Why now: when a BYE is filled mid-season (the drop-team work,
`docs/list/2026-11-21-gated-odd-league-drop.md`, scenario H), every past
BYE match is reset to unplayed and the operator settles each one: let the
teams make it up, or forfeit it. That is only workable once these outcomes
exist.
