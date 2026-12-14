---
summary: Email invites - a captain or operator emails a player their invite link (staging only)
kind: task
added: 2026-12-14
checked: 2026-12-14
---

Invite emails go out through our own mailbox (MXroute, PR #332). Jack says
email is sending. This turns the invite email on for staging so Ed can send
a real one to himself and check where it comes from and how it looks.

Also fixed: the invite screens used to say "Invite sent" even when the email
failed. They now say so ("the invite was saved, but the email didn't go
out") via `sendInviteEmail` in `src/api/mutations/sendInvite.ts`.

## Gate

`EMAIL_INVITES_ENABLED` in `src/config/featureFlags.ts`: on when `isStaging`,
off in production and local dev (no mailbox settings locally) unless
`VITE_EMAIL_INVITES=true`. On un-gate, make it plain `true` (or delete the
flag and its two checks).

## Entry points

- the **Email** button in the invite dialog (`src/components/InvitePlayerModal.tsx`), opened from **Register Player** in a placeholder player's name menu (`src/components/PlayerNameLink.tsx`)
- adding a **new player with an email** in a team's player picker (`src/components/CreatePlaceholderModal.tsx`, via `MemberCombobox` in `TeamEditorModal`): sends the invite automatically after the player is created

## Verify on staging

1. On staging, open a team you run and tap a placeholder (not-yet-registered) player's name → **Register Player**. Put in **your own** email, save it, then tap **Email**.
2. You should see "Invite sent to ...". Check your inbox (and spam): it should come from `noreply@rackemleagues.com`, show the team and captain names, and the link should open staging's sign-up/claim page.
3. If you see "the invite was saved, but the email didn't go out" instead, the mailbox settings on staging aren't in place yet. That's Jack's step 2 in `docs/ops/mxroute-app-email.md`.
4. Optional: in a team editor, add a new player with your email; the invite should arrive the same way.
