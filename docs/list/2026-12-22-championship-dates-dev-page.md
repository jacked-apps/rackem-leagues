---
summary: A developer-only page to enter and verify the BCA and APA championship dates each year
kind: task
added: 2026-12-22
checked: 2026-12-22
---

Ed, 2026-12-22: as a developer, he wants a place in production to enter the
championship dates himself, instead of a code change each year.

Today the official (dev-verified) dates arrive by migration (the 2027 ones:
`supabase/migrations/20261222215306_seed_championship_dates_2027.sql`). LOs
can already type dates in season setup, but those are unverified and voted
on. The missing piece is a page behind the existing developer role (like
Admin Reports, `withDeveloper` in src/navigation/NavRoutes.tsx) that lists
each year's BCA and APA dates, adds or fixes them, and marks them verified.

Only add a year once its organization has confirmed it: CSI lists BCA
"future dates" to 2030, but Ed doesn't trust those (venue deals are yearly).
