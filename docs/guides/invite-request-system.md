# The Invite request system

**Status:** live (2026-12-28). Three options; no app email (see below).

This is how a team gets built. It's written for us (to settle how onboarding
works) and for captains (the in-app help, `src/onboarding/InviteHelpContent.tsx`,
is the short version — keep them in step).

## The one idea

Every team has **one join link** (`/join/<token>`). Every way of inviting
hands out that same link. The captain can email or text it themselves. Whoever opens it **asks to join**; the captain
**adds or declines**. Nobody is put on a team without asking, and nobody joins
without the captain saying yes. That loop is the system.

## Who uses it

- **Captains** (and the organization's staff) open **Invite request system**
  on My Teams.
- **Players** open the link (or scan the code) and ask.

## The ways to invite

All of them lead to the same join page.

| # | Option | Best for | What the captain does |
|---|--------|----------|-----------------------|
| 1 | **Scan the QR code** | Together in person | Shows the code; the player scans it with **Scan a QR code** in the app or their phone camera |
| 2 | **Ready-to-send message** | Group text or email | Copies a message that already explains the steps and holds the link |
| 3 | **Just the link** | Anything else (their own email, DM, social) | Copies the bare link and sends it their own way |

In the dialog each option folds open and shut; Option 1 starts open.

## What happens after

1. The player signs in with their email (a code, no password), fills out a
   short profile, and taps **Ask to join this team**.
2. The captain sees the request on My Teams. If the team has placeholder
   names, the card asks "Has {name} played as one of your placeholders?" so
   the player can take over that name and keep its record.
3. **Add** → the player is on the roster. **Decline** → the player sees
   "Not added this time" with an **OK**. To ask again they scan the code or
   open the link again.

## Why there's no "we email it for you" option

Decided 2026-12-28 (Ed): links, the Player Pool and team requests are the main
way in, not app email. Our mail goes through a shared mailbox used by several
apps, with an hourly limit; onboarding at scale would pound it. Captains who
want to email a player paste the link into their own email.

## Safety valves

- **Link shared with the wrong people?** The captain can generate a new link.
  The old one stops working; requests already sent are kept.
- A player can only have one waiting request per team, and can cancel it.

## Not part of this system

- **The organization's Player Pool code** (Invite a Friend): joins the
  organization's pool, not a team. Any member can show it.
- **Placeholder invites** from the operator's screens (an email tied to one
  placeholder name).
