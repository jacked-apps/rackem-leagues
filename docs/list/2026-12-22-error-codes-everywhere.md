---
summary: Give every error message a code (like INV-03) so a pasted error points to one spot in the code
kind: task
added: 2026-12-22
checked: 2026-12-22
---

Ed, 2026-12-22: error messages should carry a unique code, so when a player
copies an error to us we can find where it came from and why.

Done so far (onboarding toasts PR): every error message stays until closed
and has a **Copy** button (src/lib/toast.ts). The invite errors have codes
INV-01 to INV-09, listed with notes in src/lib/errorCodes.ts.

Left: about 165 other error messages across about 75 files have no code yet.
Give each failure (not simple "please fill in X" messages) a code with a note,
area by area (SCORE, LINEUP, SCHED, MSG...).
src/__tests__/unit/errorCodes.test.ts keeps codes unique and listed.
