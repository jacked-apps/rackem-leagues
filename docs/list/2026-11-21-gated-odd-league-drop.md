---
summary: Drop a team from a league that already has a BYE (re-pairs the remaining weeks)
kind: task
added: 2026-11-21
checked: 2026-12-13
---

Two rules from Ed (2026-11-21), shipped together behind one gate:

- **Before any game is played**, adding or removing a team throws the schedule
  away (BYE included) and sends the operator to build a fresh one, so every
  season starts with a "perfect" schedule.
- **Once games are played**, dropping a team from a league that has a BYE
  re-pairs the remaining weeks: the dropped team's opponent and the bye-week
  team play each other (Ed's hybrid pulls in one more match when that would
  pile up repeats). The team is withdrawn, never deleted. An even league keeps
  `drop_team_mid_season`.

Not gated (a plain fix): clearing a schedule now also removes its BYE.

## Ed's rules, 2026-12-13 (replace the "always rebuild before play" rule above)

The schedule has an EVEN number of spots: the real teams, plus a BYE when
the count is odd. Whether the schedule must change depends only on whether
the number of spots changes.

- **Spots stay the same: swap with the BYE, never rebuild.**
  - Drop from an even league (8 → 7): the dropped team BECOMES the BYE. Every
    match and lineup record that held the dropped team now holds the BYE.
    Who plays whom, and which week, stays exactly as it was; the only
    difference is the dropped team's name is now the BYE.
  - Add to an odd league (7 + BYE → 8): the BYE becomes the new real team
    and plays in the BYE's place. (Mid-season version: the next scenario,
    still to be talked through.)
- **Spots change: the schedule has to change.**
  - 7 + BYE, drop one → 6 spots. Before play: rebuild. After play: re-pair
    the remaining weeks (the hybrid above).
  - 6 → 7 needs an 8-spot schedule; 8 → 9 needs a 10-spot schedule. Before
    play: rebuild. After play: still to be talked through.
- **Standings, mid-season drop:** the points the dropped team's opponents
  earned against it still count. The dropped team's name is hidden from the
  standings, like the BYE (which is always hidden).

**How the swaps work (Ed, 2026-12-13):**

- A BYE is an actual team with no players and no captain.
- **Filling a BYE** (a team joins an odd league): give the BYE team a name,
  a captain and players, and it is ready to play. Its matches are already
  in the schedule.
- **Dropping a team, no game played yet:** remove its captain and players
  and rename it BYE. Simplest change; nothing to keep.
- **Dropping a team, at least one match played:** the team must stay (its
  past match records need it), so it is marked withdrawn and a NEW BYE team
  takes its place in the remaining matches. (This is what
  `drop_team_mid_season` does.)
- The two directions are deliberately not mirror images: a BYE can simply
  become a team, but a team that has played cannot simply become the BYE.

Already true today: `drop_team_mid_season` (8 → 7 after play) moves the
remaining matches + lineups to a BYE and withdraws the team, and standings
(`src/api/queries/standings.ts`) hide bye / withdrawn teams while counting
their matches for opponents. Not yet: the same swap BEFORE play (the branch
currently rebuilds instead), and filling a BYE with a new team.

Test-data note: the 7-team dev league's first weeks are in the past, so the
nightly bye sweep settles them and the app treats the season as started.
Re-run `database/dev_seed_odd_league.sql` (starts a week out) before
testing "before play".

## Gate

`isProduction` in `src/operator/team-management/useTeamDrop.ts` (`dropLegacy`
in production, `dropGated` elsewhere) and `!isProduction` on the rebuild after
an add in `handleTeamCreateSuccess` (`useTeamActions.ts`). Production keeps
the old behavior: pre-season the team becomes the BYE, mid-season
`drop_team_mid_season` (which refuses an odd league), and adding a team keeps
the schedule. On un-gate, delete `dropLegacy` (and `convertTeamToBye` if nothing
else uses it).

## Entry points

- the trash can on a team card on Manage Teams, via `handleDeleteTeam` in `src/operator/team-management/useTeamDrop.ts`
- the Add Team save on Manage Teams, via `handleTeamCreateSuccess` in `src/operator/team-management/useTeamActions.ts`

## Verify on staging

Use the 7-team dev league (`database/dev_seed_odd_league.sql`) or any odd league.
Before any week is played: remove a team → you land on schedule setup; the new
schedule has no BYE at 6 teams. Add a team → schedule cleared, rebuild → exactly
one BYE at 7. Then play a few weeks and drop a team: played weeks unchanged;
each remaining week every team plays once and nobody gets a bye from the drop;
venues and tables follow the new home team; the dropped team is gone from
standings with its old results kept.
