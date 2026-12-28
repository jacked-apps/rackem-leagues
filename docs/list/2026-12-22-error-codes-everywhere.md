---
summary: Give every error message a code (like INV-03) so a pasted error points to one spot in the code
kind: task
added: 2026-12-22
checked: 2026-12-28
---

Ed, 2026-12-22: error messages should carry a unique code, so when a player
copies an error to us we can find where it came from and why.

Ed, 2026-12-28 (low to middle priority): "I really like these codes. I want
them throughout the app." They make troubleshooting far easier, especially
during live tech support. Change Start Date is the template; expand from there.

**The template** is written at the top of `src/lib/errorCodes.ts` ("How an
error message should work"). In short:
- Real failure: "Sorry, we ran into a problem [doing X] (code ABC-01).
  [Nothing was changed.] Please try again, or contact us to report the
  problem." Error toast with the Copy button.
- The Copy text and the log name the step that failed and the database's
  own reason.
- Expected refusal ("games have already been played"): a plain sentence that
  says what to do instead. No apology, no code.
- "Please fill in X": no code.

Done so far:
- Every error message stays until closed and has a **Copy** button
  (`src/lib/toast.ts`).
- Invite errors INV-01 to INV-09.
- Change Start Date SCH-01 and SCH-02, the first to follow the full template
  (2026-12-28).

Left:
- Bring INV-01 to INV-09 up to the template wording.
- About 165 other error messages across about 75 files have no code yet. Go
  area by area (SCORE, LINEUP, SCH, MSG...), most-used screens first (match
  night scoring, lineups, joining a team).

`src/__tests__/unit/errorCodes.test.ts` keeps codes unique and listed.
