---
summary: Halve card padding on phones across the whole app, so lists show more per screen
kind: task
added: 2026-12-08
checked: 2026-12-08
---

Ed, 2026-12-08, testing Find a League on his phone: cards have so much padding
that only a couple of list items fit on a phone screen. Fine on big screens.

Decided (Ed): fix it once in the shared Card (`src/components/ui/card.tsx`),
whole app, on its OWN branch (not inside the Player Pool work). Do it after
the open work is finished.

The change: Card's `py-6 gap-6` and the `px-6` on CardHeader / CardContent /
CardFooter (24px) become 12px below the `sm` breakpoint (`py-3 gap-3 px-3
sm:py-6 sm:gap-6 sm:px-6`); tablets and desktops unchanged. Same information,
more of it on screen.

Then look over the busiest phone screens (My Teams, scoring, schedule,
standings, Player Pool) for anything that now looks cramped, and fix those
touches on the same branch.
