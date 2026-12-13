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
- `/pool/:poolId` (from search) and `/pool/join/:token` (the LO's link / QR):
  `src/navigation/NavRoutes.tsx` renders `src/playerPool/PoolPage.tsx`
- `/player-pool/:orgId` LO screen: `src/navigation/NavRoutes.tsx` renders
  `src/playerPool/PlayerPoolPage.tsx`; its only door is the "Open the Player
  Pool" button on the (already gated) Player Pool card
- My Teams organization headings link to `/pool/:poolId`, and pool-only
  organizations get a heading (production shows plain names and no pool-only
  headings): `src/player/MyTeams.tsx` (`const poolsOn = !isProduction`) renders
  `src/player/OrgGroupHeading.tsx`

## Verify on staging

- My Teams groups your teams under each organization's name. The name (with
  a > arrow) opens that organization's page. An organization whose pool you
  joined with no team there yet shows its name and "You're in their Player
  Pool. No team yet." Remove yourself from that pool and the heading goes away.

- Organization Settings shows a Player Pool card that says Open, with the words
  explaining it. Switch it to Closed and back; the words change.
- The link and QR code are there, and "Copy invite message" copies a friendly
  message with the link.
- Home → "Find a League" lists the most active organizations before you type
  (most leagues running first, e.g. "4 leagues running"); tap one to open it.
  Close your pool and it drops off this list too.
- Home → "Find a League" opens the search page. Type part of your organization's
  name, the LO's name, a venue, a city or a zip: your organization shows up with
  "Matched ..." saying why. A misspelling (e.g. "biliards") still finds it.
- Close the pool on Organization Settings: it disappears from search. Open it again.
- Tap a search result: the organization page shows its name, city, "Run by ...",
  its leagues (or "New leagues coming soon") and venues.
- Open the LO link (or scan the QR) on your phone while signed out: the card says
  "New here? Enter your email for our quick registration." and its (i) lists the
  four steps. Sign in with the email code right on the page (a new email asks
  for a short profile, then comes back).
- Tap "Add me to the pool": you see "Great! You're in the ... Player Pool. We're
  letting <LO> know you joined. Can we tell them what you're interested in?"
  with the running leagues to tick, Days and Games (each with Any; Any checks
  them all, un-checking one turns Any off), what you're looking for and a note.
  The button says "Just tell them I'm here" until you pick or type something,
  then "Send".
- Press it: the league operator gets a message from that player in Messages
  (and a phone alert if alerts are on) listing only what was answered; they can
  reply right there. Reloading the page doesn't send it twice. Then you see
  "You're in the ... Player Pool" with "Message <LO>" (opens that same chat)
  and "Remove me from this list". The picks are only in the message; nothing
  else keeps them (specifics belong to the planned want ads).
- Organization Settings → Player Pool card → "Open the Player Pool". Everyone
  who has played for you is listed as "Previous player"; the test join from your
  phone shows as "Invited" (or "Returning" if that account has played before),
  with their phone and email. Players on a current team
  say "On a team: Team (Night)".
- Tap Hide on someone: they leave the list. Turn on "Show hidden": they're back
  as "Past player" with a Bring back button. Type a private note and Save note.
- Sort by "Last name A–Z" and search by a name or nickname.
