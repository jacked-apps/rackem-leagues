---
summary: Staging-only dev tools to set up invite and email tests in one tap
kind: idea
added: 2026-12-23
checked: 2026-12-23
---

Ed (2026-12-23), while testing onboarding emails on staging: every test
needs a league, a placeholder and a `+test` email set up by hand.

Idea, staging only (hidden in production):
- **Make me a test invite**: makes a throwaway placeholder on a test team with
  Ed's `+test` address and sends the real invite in one tap. Real sending is
  still the point: it proves delivery and that the buttons work.
- **Clean up test players**: removes everything it made, so it can be run again.
- Maybe: preview each email (invite, sign-in) on screen without sending, for
  checking wording.
