---
summary: Leaving a Player Pool while on a team (takes you off the organization's current teams) - DON'T un-gate until Ed tests it
kind: task
added: 2026-12-29
checked: 2026-12-29
---

Built in #366. **Ed: do not un-gate until I've tested it myself** (2026-12-29).

## Gate
`showLeaveOption()` in `src/playerPool/leaveGate.ts`: in production, someone on
a current team in that organization gets no leave option (no "Leave {org}"
button, no captain line). Staging and local show it. Someone with no current
team there can leave the list in production as before (nobody comes off a team).

## Entry points
- "Leave {org}" button + confirm: `src/playerPool/LeavePoolButton.tsx`
  (used in `PoolJoinedCard.tsx` and `PoolMemberCard.tsx`, on the organization
  page `src/playerPool/PoolPage.tsx`). This is the only door to
  `leave_player_pool` in the app.

## Verify on staging
1. As a player on a team (not captain), open the organization's page from My
   Teams. Tap "Leave {org}": the confirm names your team. Tap Stay: nothing
   changes. Leave: you're off the team on My Teams; past seasons still show.
2. As a captain: no Leave button, a line saying to talk to your league operator.
3. As the operator, put the player from step 1 back on a team in Edit Team and
   save: it stops and says they left the Player Pool.
4. As that player, ask to join the team by its QR code or link; once approved
   they're back in the pool and on the team.

On un-gate: delete `leaveGate.ts` (+ test) and its two uses, this file and its
list line, and add a What's New note for players.
