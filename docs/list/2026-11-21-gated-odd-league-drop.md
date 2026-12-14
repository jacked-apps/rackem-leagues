---
summary: Drop a team from a league that already has a BYE (re-pairs the remaining weeks)
kind: task
added: 2026-11-21
checked: 2026-12-14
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

## The eight scenarios (Ed, 2026-12-13)

Every add or drop must leave three things right: 1. team records, 2. the
schedule (who plays whom, which week), 3. match + lineup records. "Even" =
even number of real teams (no BYE); "odd" = a BYE makes the spots even.

Before any game is played:

| # | Change | Team records | Schedule | Match + lineup records |
|---|---|---|---|---|
| A | Even -1 (8 to 7) | Dropped team: captain + players removed, renamed BYE | No change | Same row is now the BYE; its entered lineups cleared |
| B | Even +1 (8 to 9) | New team | Rebuild (10 spots, app adds a BYE) | All deleted and made again |
| C | Odd -1 (7+BYE to 6) | Dropped team and BYE removed | Rebuild (6 spots) | All deleted and made again |
| D | Odd +1 (7+BYE to 8) | BYE gets name, captain, players, home venue | No change | Same row; its home matches get the new venue + tables |

After at least one game is played:

| # | Change | Team records | Schedule | Match + lineup records |
|---|---|---|---|---|
| E | Even -1 (8 to 7) | Dropped team withdrawn (kept); new BYE created | No change | Remaining matches + lineups move to the new BYE; played stay (opponents keep points; dropped team hidden from standings) |
| F | Even +1 (8 to 9) | New team + new BYE | Remaining weeks re-made for 10 spots: a hybrid re-pairing like G | Remaining matches made again; played untouched. OPEN: to be designed |
| G | Odd -1 (7+BYE to 6) | Dropped team withdrawn; BYE kept | Remaining weeks re-paired (the hybrid) | Remaining rewritten; played untouched. Built, needs Ed's test |
| H | Odd +1 (7+BYE to 8) | BYE filled in place: name, captain, players, home venue (same row, like D) | No change | ALL of the BYE's matches, past ones included, reset to unplayed (winner cleared, status scheduled): past ones become makeups the LO settles one by one (makeup, or forfeit). Home matches get the new venue + tables |

H notes: the captain must be set when the BYE is filled, or the nightly
`sweep_auto_forfeits` (settles a past match when exactly one side has no
captain) re-settles the reset matches. The opponents lose their bye wins
until the LO settles each one. Settling needs the forfeit outcomes in
`docs/list/2026-12-13-lo-forfeit-outcomes.md` (high priority, Next).

F decided (Ed 2026-12-13): a new BYE is created; for every week already
played, the new team is recorded against that BYE as NO WINNER, NO POINTS (no
free wins: the late team starts at a disadvantage, and is told so before
joining). The remaining weeks are re-paired for 10 spots with the same kind of
hybrid as G; played weeks untouched. Build note: the past "new team vs BYE"
matches must be written already settled (no winner), or the nightly
sweep_auto_forfeits hands the new team those wins. Standings must treat them as
not counted (not a tie). Uses the "no winner" outcome in
`docs/list/2026-12-13-lo-forfeit-outcomes.md`.

F built 2026-12-14 (`planLateJoin` + `apply_late_join`): played weeks are
saved as forfeited with no winner (standings count only completed matches,
so no win and no loss); each remaining week one match is split so the new
team plays and one team gets the bye. Needs Ed's test.

Tested by Ed on local 2026-12-14: A, B, C, D, E, G and H (with the makeup
checklist) all pass. G fix from that test: once the league is even, a BYE left
with no upcoming weeks is retired (deleted if matchless, else withdrawn) so Add
Team no longer offers to "fill" a BYE with no matches.

H refined (Ed 2026-12-14): the LO picks, per past bye week, "allow makeup"
(reopen it) or let it stand (opponent keeps the win; the new team carries the
loss, which only leaves it behind in wins). Venue is not required here: a
captain must set it before reaching the lineup or schedule pages.

Built 2026-12-13: A (`drop_team_to_bye_preseason`), D + H (Fill on the BYE's
card, then `finish_bye_fill`). All eight built. To test: F.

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
- the Fill (edit) save on the BYE's card, same handler (`finishFill`)

## Verify on staging

Use the 7-team dev league (`database/dev_seed_odd_league.sql`) or any odd league.
Before any week is played:
- (C) odd league, remove a team → you land on schedule setup; the new
  schedule has no BYE at 6 teams.
- (D) odd league, Fill the BYE (name, captain, venue) → schedule unchanged; the
  new team's home matches show its venue and tables.
- (A) even league (no BYE), remove a team → it becomes the BYE in place; the
  schedule is unchanged; its opponents now show a bye that week.
- (B) even league, Add Team → schedule cleared, rebuild → exactly one BYE.
After a few weeks (H): Fill the BYE → before it saves, a list of the past bye
weeks, each with "Allow makeup" (all unticked). Ticked weeks reopen as makeups
(that opponent loses the bye win until it's played or scored); unticked weeks
stand (opponent keeps the win, the new team carries the loss). Upcoming weeks
unchanged, with the new team's venue on its home matches. Back = nothing saved. Then play a few weeks and drop a team: played weeks unchanged;
each remaining week every team plays once and nobody gets a bye from the drop;
venues and tables follow the new home team; the dropped team is gone from
standings with its old results kept.
