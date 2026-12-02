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
- Home "Find a League" card opens `/find` (production keeps the Coming Soon
  card): `src/pages/Home.tsx`
- `/find` search page: `src/navigation/NavRoutes.tsx` renders
  `src/playerPool/FindOrganizationPage.tsx`
- Later units add: `/pool/:poolId`, `/pool/join/:token`, and the Player Pool
  screen link. Each gets the same gate and a line here.

## Verify on staging

- Organization Settings shows a Player Pool card that says Open, with the words
  explaining it. Switch it to Closed and back; the words change.
- The link and QR code are there, and "Copy invite message" copies a friendly
  message with the link.
- Home → "Find a League" opens the search page. Type part of your organization's
  name, the LO's name, a venue, a city or a zip: your organization shows up with
  "Matched ..." saying why. A misspelling (e.g. "biliards") still finds it.
- Close the pool on Organization Settings: it disappears from search. Open it again.
