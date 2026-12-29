---
summary: Player codes - My player code on Profile and Scan player in Edit Team (needs a real phone camera test)
kind: task
added: 2026-12-29
checked: 2026-12-29
---

Built on feat/picker-step2. Tested locally except the camera: dev mode is plain
http, so a phone can't open its camera there. Ed tests on staging with a real
phone, then says un-gate.

## Gate
`showPlayerCodes()` in `src/components/playerPicker/playerCodeGate.ts`: off in
production, on in staging and local. All three doors below use it; flip them
together.

## Entry points
- "Scan player" in Edit Team's Add a player window:
  `src/operator/AddRosterPlayerDialog.tsx` (button: `src/components/playerPicker/ScanPlayerButton.tsx`)
- "My player code" card at the bottom of Profile: `src/profile/Profile.tsx`
  (card: `src/profile/MyPlayerCodeCard.tsx`)
- The `/player-code/:code` page (what a phone's own camera opens):
  `src/navigation/NavRoutes.tsx` (page: `src/onboarding/PlayerCodeInfoPage.tsx`)

## Verify on staging
1. Player (phone A): Profile, bottom: a "Player: {name}" QR shows straight away.
2. Captain (phone B): My Teams, Edit Team, + Add a player, Scan player. Allow
   the camera, point at phone A. The player lands in the roster; Save Changes.
3. Phone A leaves Profile; phone B scans the old code: "That code isn't open
   anymore."
4. Phone B scans a team code with Scan player: it says that's a team code.
5. The Add a player window fills the phone screen; Cancel at the bottom closes it.
6. Point any phone's own camera app at a player code: it opens a page saying a
   captain scans it from Edit Team.

On un-gate: delete `playerCodeGate.ts` (+ test) and its three uses and the
production test in `AddRosterPlayerDialog.test.tsx`, this file and its list
line, and add the What's New notes for players and captains about player codes.
