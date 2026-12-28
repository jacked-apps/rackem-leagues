---
summary: Split the one big dev seed into a few pieces (logins, players, org, leagues) that can each be re-run on their own
kind: task
added: 2026-12-28
checked: 2026-12-28
---

Ed's call on 2026-12-28 (medium to low priority).

`database/dev_starting_point.sql` was built as one master seed so local setup
was a single paste. The app has outgrown that:

- Every run deletes and re-makes the test logins (`dev@test.com`, cap1-3) and
  the 130 fake players, even when you only want fresh leagues. That wipes
  their messages, races and anything else made with them.
- It broke for months without anyone noticing: once a test login had played a
  Room Race, the delete step stopped and the leagues never got made. Fixed on
  2026-12-28 (the clean-up now clears anything pointing at the seed people),
  but the root problem is one file doing everything.
- `pnpm run dev:fresh-seasons` (2026-12-28) is a stop-gap: it re-runs only the
  league steps by cutting them out of the big file.

Idea, not too fine-grained: a few files that each stand alone and can be
re-run safely —
1. test logins (create if missing, never delete),
2. fake player pool (add if missing),
3. test org + venue,
4. leagues / seasons / teams / matches (the part that goes stale).

Plus one "do it all" entry for a brand-new database. Keep the first-time setup
as simple as it is today.
