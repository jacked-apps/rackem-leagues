---
summary: Player Pool - players find an organization and join its pool (gated until Ed checks staging)
kind: task
added: 2026-12-01
checked: 2026-12-01
---

Plan: `docs/plans/2026-12-01-001-feat-player-pool-plan.md`. Must be un-gated and
released before the January 2027 Sunday + Tuesday leagues start.

## Gate

`!isProduction` from `@/config/environment`. The database parts (tables, RPCs)
ship ungated; nothing reaches them without a door.

## Entry points

- Player Pool card on Organization Settings (open/closed switch, share link, QR):
  `src/operator/OrganizationSettings.tsx` renders `src/playerPool/PlayerPoolSettingsCard.tsx`
- Later units add: the Home "Find a League" card, `/find`, `/pool/:poolId`,
  `/pool/join/:token`, and the Player Pool screen link. Each gets the same gate
  and a line here.

## Verify on staging

- Organization Settings shows a Player Pool card that says Open, with the words
  explaining it. Switch it to Closed and back; the words change.
- The link and QR code are there, and "Copy invite message" copies a friendly
  message with the link.
