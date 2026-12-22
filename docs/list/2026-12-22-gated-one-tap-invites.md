---
summary: One-tap email invites - the email signs the player in; new players get their name prefilled, then Join
kind: task
added: 2026-12-22
checked: 2026-12-22
---

Onboarding overhaul 2.1 (plan: docs/plans/2026-12-22-001-feat-onboarding-overhaul-plan.md).
The invite email's button signs the player in (no password, no code), via a
Continue tap on our page so mail scanners can't use it up. New players get
the profile form with the placeholder's name filled in, then Join merges the
placeholder into their account. Gated because it needs a real email to test.

## Gate

`ONE_TAP_INVITES_ENABLED` in `src/config/featureFlags.ts`: on everywhere but
production unless `VITE_ONE_TAP_INVITES=true`. On un-gate, delete the flag
and its two checks, in the same PR that makes email invites live in
production (`EMAIL_INVITES_ENABLED`, PR #338): production invites need this
page, because the old one can't sign up a brand-new player.

## Entry points

- the `/claim-player` route (`src/navigation/NavRoutes.tsx`): the new `ClaimInvitePage` when on, the old `ClaimPlayer` when off
- the one-tap sign-in in the invite email: `sendInviteEmail` (`src/api/mutations/sendInvite.ts`) sends `oneTap`, and `send-invite` only makes the key when it's true. Callers: the invite dialog's **Email** button (`src/components/InvitePlayerModal.tsx`) and adding a new player with an email (`src/components/CreatePlaceholderModal.tsx`)

## Verify on staging

Use a private (incognito) window on your phone or computer for each email,
so you aren't already signed in as someone else.

1. **New player.** As the LO, add a placeholder to a team with an email that
   has never signed up (e.g. edpoplet+new1@gmail.com) and tap **Email**. In
   the email, tap **Join the Team**. Expect "Hi {first name}!" and who
   invited you, then **Continue** → the profile form with first and last name
   filled in → add city/state, Save → the Join screen for the team → **Join**
   → My Teams shows the team.
2. **Existing account.** Invite an email that already has an account
   (edpoplet@gmail.com) for another placeholder. The email says "Claim Your
   Player History". Continue goes straight to the Join screen (no profile
   form).
3. **Link used twice.** Tap the button in test 1's email again. Expect "This
   invite can't be used" (already used).
4. **This isn't me.** New placeholder + new email, Continue, Save the profile,
   then tap **This isn't me**. Back as the LO, that player shows **Declined**.
5. **Late opener (optional).** Open an invite more than an hour after it was
   sent. Expect the same greeting with your email already filled in and a
   button to email a sign-in. That email currently has a code (a link comes
   with plan item 2.1c).
