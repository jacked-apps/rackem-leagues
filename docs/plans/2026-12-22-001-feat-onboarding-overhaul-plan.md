---
title: Onboarding overhaul - every way into a team, made easy
status: in progress (Phase 1 and 2.1 merged; 2.1 gated until Ed checks it on staging)
created: 2026-12-22
deadline: as much as possible live before the January 2027 leagues start
---

# Onboarding overhaul

**Status:** planned 2026-12-22; Phase 1 + 2.1 merged in #339 (2.1 gated, see docs/list/2026-12-22-gated-one-tap-invites.md). Each item below gets its
own status as it lands.

## Why

Ed (2026-12-22): "onboarding is more important to get done than the
forfeits. Forfeits are rare and we are starting an onboarding very soon."
Two new leagues start in January with a lot of players who have never used
the app. Every way into a team has to be easy: invites from captains and
the league operator, players finding a league, and players asking to join.

Order (Ed): fast and easy first, then the most valuable for the most people
or the most problematic, then the rest. One item at a time, each fixed
properly and tested.

## How it works today (map, 2026-12-22)

- **Team join link / QR** (`src/onboarding/InviteMyTeamButton.tsx`, `/join/:token`, `TeamJoinPage.tsx`): a captain shares one link; the player signs in with an emailed code, fills a short profile and taps "Ask to join this team"; the captain or operator approves it in `JoinRequestList` (My Teams) or the league page's Onboarding card.
- **Personal invite** (`InvitePlayerModal.tsx`, `send-invite`, `invite_tokens`): an email or link for one placeholder player; opens `/register?claim=` (new account) or `/claim-player` (existing account). Only from the team edit screen.
- **Operator**: Manage Teams (same team editor), the league page's Onboarding card (captains not yet joined, with copy-link), Manage Players (pending invites, placeholders, merge tool), Player Pool screen.
- **Player on their own**: Find a League (`/find`), join a Player Pool (`/pool/...`), My Teams' "no teams yet" card.

## The work

### Phase 1 - fast and easy

| # | Item | Status |
|---|---|---|
| 1.1 | Wording: the captain guide and the share message say tap "Add me" and "Copy invite message"; the buttons say "Ask to join this team" and "Invite message". Make them match. | done |
| 1.2 | My Teams' "no teams yet" card points players to **Find a League** (`/find`), not only Home. | done |
| 1.3 | Remove stale "coming soon" text: the invite dialog's always-disabled **Message** button, and the Player Pool's "New leagues coming soon". | done |
| 1.4 | A declined join request tells the player ("Not added this time", with Ask again) instead of just showing the Ask button again. | done |
| 1.5 | An invite the player turned down ("This isn't me") shows as **Declined** to the captain/operator (today the badge doesn't know that status). | done |
| 1.6 | Clean-ups: the out-of-date league-finder list item (Find a League exists now), the misleading "fuzzy matching" comment in `CompleteProfileForm`, the domain TODO in `getEnvironment`. | done |

### Phase 2 - most valuable / most problematic

| # | Item | Status |
|---|---|---|
| 2.1 | **Email invite: one tap from the email to the team** (Ed 2026-12-22, after testing the staging invite: it asked for an email he'd just come from and a password). (a) The invite email's button signs them in with one tap (a Supabase sign-in link; no code, no password); it opens our page with a **Continue** button so email virus-scanners that open links can't use it up. (b) A brand-new person lands on **Complete your profile** with first and last name filled in from the placeholder, then one tap **Join**, with the team history and "This isn't me" on that screen. (c) Opened after the one-tap part expires (1 hour; the invite itself lasts 7 days): the page still knows who they are and emails a fresh sign-in to the address already filled in. New people fill the profile form, then Join merges the placeholder into it (the same tested merge existing players use). (d) Fixes send-invite deciding "new or existing account" from only the first 50 accounts. | merged #339, gated |
| 2.1b | **Retire the password sign-up page** (`/register`): emailed-code sign-in already creates accounts. `/register?claim=` links forward to the invite page; the invite dialog's **Share link / QR** becomes a real invite link (today it claims with no invite code). Passwords become an optional "set a password" on the profile page. | merged #343: /register forwards old links (invite → /claim-player; a claim with no token is NOT honoured, it let anyone take over the placeholder); every Create account goes to sign-in worded for a new account (`/login?new=1`); Share link / QR is the player's personal invite link once an invite exists. A profile-page "set a password" was left out: Forgot password already sets one, and nobody needs a password now. |
| 2.1c | **Sign-in email with both a code and a link** (Ed 2026-12-22): the link signs in on the device you read email on, the code works across devices. Same Continue-button page so scanners can't burn it. Needs the email template updated in the staging and production Supabase dashboards. Keep **Email OTP expiration** at 1 hour: the same setting governs the 6-digit codes, and a code alive for a day is easier to guess. | merged #344: the sign-in email has the code AND a Sign me in button (same one-time key, 1 hour); /confirm signs in only on Continue (scanner-safe; it used to sign in on load) and returns to the page the code was asked on. Live once both templates are pasted into the staging and production dashboards (docs/ops/mxroute-production-email.md Step 5). |
| 2.1d | **Messages and errors** (Ed 2026-12-22, while testing invites): toasts stay 10 seconds and list without overlapping; errors stay until closed with a **Copy** button and a code (INV-01...); the invite dialog's button reads **Save & Email** until the address is saved, and a failed save sends nothing. Codes for the rest of the app: docs/list/2026-12-22-error-codes-everywhere.md. | merged #340 |
| 2.2 | **Tell the captain and operator the moment someone asks to join** (push notification + an in-app message with a button to the request). Today there is only a menu badge. | merged #345 (Ed 2026-12-22): the request arrives as a DM from the player to the captain (LO staff only when the captain has no account; a future LO setting slots into `join_request_alert_recipients`), pushed like any DM; Messages pins it with a "Join request" label until handled; the team card shows "N join requests waiting", opening that team's Approve / Decline window. Not inside Edit Team: it saves the roster as opened and would drop an approved player. |
| 2.3 | **A captain's link claims their spot directly.** The operator's "Captains to onboard" link is personal to that captain: signing in through it makes them the captain, no ask-and-approve and no chance of a duplicate. | merged #346: each captain on "Captains to onboard" gets an **Invite** button, the same email invite players get, sent by the LO. Its link is tied to the captain's email, and joining through it merges the captain placeholder into their account, which makes them captain (no request, no duplicate). "Copy team link" stays for captains with no email (that path is a request the LO approves). |
| 2.4 | **Match a joiner to their placeholder automatically.** When someone asks to join and the team has a placeholder with the same name (or their email), the request card picks that placeholder for the approver, so "Add" can't create a duplicate by mistake. | merged #347: the database picks the open spot (the one they chose, else same email, else the ONLY spot with their name; two same-name spots = no guess). The card says "Looks like X on this team (same name)", offers "Connect them to X" first, and "just add as new" warns it may make a duplicate. |
| 2.5 | **Email invites from any screen**: from a team it invites to the team; anywhere else it invites to the organization's Player Pool. The Email button never grays out. | Invite a Friend merged #348 (every player's menu: each organization's pool link, message, QR; LO pool page card). Personal email invite merged #349: with no team the email says "(inviter) invited you to play with (organization)", accepting keeps their history and adds them to its Player Pool; the claim screen says "Join (organization)". Email sending stays behind the existing EMAIL_INVITES_ENABLED gate (staging). |
| 2.6 | **Pool to team**: a "Put on a team" button on the operator's Player Pool screen (and a message button). | merged #350: each person on the operator's Player Pool has **Put on a team** (pick a team in a season that hasn't finished, shown as "6 of 8 players"; no roster limit, same as approving a request) and **Message** (opens a chat; only with an account, not opted out). |
| 2.7 | **Which teams is this player on?**: tapping a name shows their teams; the operator can search a player and see where they play. Stops duplicates like Robert Lipham. | merged #351: every name popover shows **Teams this season** (team + league, or "Not on a team this season"). The search half already existed: **Manage Players** on the operator dashboard searches the organization and lists each player's teams. |

### Phase 3 - the rest

| # | Item | Status |
|---|---|---|
| 3.1 | **One status view** for each team: who was invited by email, who used the link, who's waiting for approval, who's in. Today the two invite systems don't know about each other. | built on feat/team-invite-status: the captain's expanded team card (My Teams) has **Sign-ups** ("3 of 8 signed up"): Asked to join (Review opens Approve / Decline), Not invited yet (Invite), Invited (Invited / Expires in 2 days / Expired / Declined, with Resend), Signed up. Built from the existing invite and request reads, no new query. The LO keeps the invite badges in Edit Team and the all-players roster. |
| 3.2 | **Fix a wrong email on a pending invite** without the operator: the captain can correct it (the old invite is cancelled, a new one sent). Remind or resend before an invite expires (7 days). | merged #353. The wrong-email half already worked: saving a new email in the invite window (captain or LO) cancels the old pending invite (trigger ensure_placeholder_invite_token, tested in inviteTokensPendingUnique.db.test.ts), and Resend restarts the 7 days. New: inside an invite's last 48 hours the badge reads "Expires in 2 days" / "Expires in under a day" instead of "Invited". No automatic reminder email (would need online testing; risks feeling spammy). |
| 3.3 | **Device Handoff** (sign a player up on the captain's phone): check whether it signs the captain out or swaps their session; fix so the captain stays signed in. | merged #352: it DID swap the session (signUp returns a session when email confirmation is off, and the app client kept it, so the captain's phone ended up signed in as the new player). The sign-up now runs on a one-off client that keeps nothing; a taken email or an already-claimed spot is refused in words instead of failing quietly. |
| 3.4 | **Approve several join requests at once** for the operator on sign-up night. | not started |
| 3.6 | **Join by the team's QR is the main way onto a team** (Ed 2026-12-27, after staging tests: "this should be the #1 way for teams to get built"). (a) **Scan a code** in the app opens the camera; scanning a captain's Invite my team QR opens that team's Ask to join. (b) Signing up from a team link files the request by itself when the profile is done, even if the sign-in email lands somewhere else (staging stranded a new player that way; it also had no Redirect URLs, which Ed fixed). (c) The player sees "Waiting for approval" on My Teams, with Message the captain and Cancel. | built on feat/join-flow-followups |
| 3.7 | **Invite window clean-up** (Ed 2026-12-27): Save alone sets up a quiet invite but said "Invite sent"; Email / Save only / Share link together; drop the do-nothing "Invite Only"; honest status; a saved-only invite names the right captain and team. | not started (docs/list/2026-12-27-email-invite-screen.md) |
| 3.5 | Want ads (`docs/list/2026-12-09-want-ads.md`): players looking for a team, teams looking for a player. Only if time allows before January. | not started |

## Rules for every item

- One branch and pull request per item (Phase 1's small fixes can share one).
- Tests proven able to fail; a query change gets a real-database test.
- Ed tests it; tested features ship live (no staging gate) unless they need online testing.
- Update this plan's status column in the same PR.

## Questions still open for Ed

- Does the operator enter every team and roster up front (then invite), or do captains build their own teams? This decides whether 2.3 or 2.4 matters more.
- Will there be a sign-up night at the venue? If yes, 3.4 moves up.
