---
summary: A banner under the DEV / BETA bar that nags developers when there's no upcoming BCA or APA championship date
kind: task
added: 2026-12-28
checked: 2026-12-28
---

Ed, 2026-12-28 (low priority).

Assume the real championship dates are in the database (the same ones as
production). Instead of showing them on pages, a developer should be told
when they run out:

- Once the latest BCA date (or APA date) is in the past, a second banner shows
  right under the environment banner (red "DEV" bar locally, "BETA" on
  staging) on every page: "We don't have an upcoming BCA championship date."
  Same for APA.
- It goes away once a future date is entered.
- Only developers see it. Production: show it to the developer role only
  (the environment bar isn't shown there, so it sits at the top).

Today: the 2027 BCA date is about February 2027, so the banner would first
appear after that unless the 2028 date is added.

Pairs with [the championship dates developer page](2026-12-22-championship-dates-dev-page.md),
which is where the nag would send you to add the date. Banner lives near
`src/components/EnvironmentBanner.tsx`; dates come from
`fetchChampionshipDateOptions` in `src/utils/tournamentUtils.ts`.

Related, done 2026-12-28: the "BCA Championship / APA Championship: Not
scheduled" lines were removed from the season Schedule page's summary box.
