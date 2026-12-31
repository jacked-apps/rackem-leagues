---
summary: Tests owed - everything built but not yet tried by Ed, to do in one sitting
kind: task
added: 2026-12-31
checked: 2026-12-31
---

Ed 2026-12-31: keep one list of everything waiting on a test, so we can plan
one sitting for all of it. Claude adds a line whenever something lands; a line
goes when Ed says it passed. Gated items keep their own checklist (linked).

## Staging, needs a real phone (camera)
- Player codes (gated): checklist in
  [2026-12-29-gated-player-codes.md](2026-12-29-gated-player-codes.md).
  Two phones: one shows My player code, the other uses Scan player.
- Join a team by scanning the captain's code (#358) and team / organization
  QR codes, scan to join (#360): a phone camera on the code opens the right
  join screen.

## Staging, any screen
- Compact join request card for captains (#361): a request shows as one small
  card with Approve / Decline.
- Leaving a Player Pool while on a team (gated, Ed tests before un-gating):
  checklist in [2026-12-29-gated-leave-pool-teams.md](2026-12-29-gated-leave-pool-teams.md).

## Local or staging, any screen (feat/picker-step3)
- Manage Players: tap Select Player, a window opens with Player Pool / All
  players chips; pick someone and their details load; X clears.
- Add Staff (Operator dashboard): same window; current staff aren't listed;
  pick, then Add as Admin.
- Edit Team, + Add a player: pick or scan someone, then "Add {name} to your team?" Confirm. They appear at the BOTTOM of the list, the team is already saved (close with X and reopen: still there), and Edit Team stays open. Cancel adds nobody. Remove someone first, then add: the new player still goes to the bottom.
- Edit Team, + Add a player (production look): without Scan player, the line
  under the title says only "Search your Player Pool."
