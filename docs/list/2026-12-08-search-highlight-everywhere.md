---
summary: Mark where each search result matched on every search in the app, not just Find a League
kind: task
added: 2026-12-08
checked: 2026-12-08
---

Ed, 2026-12-08, testing Find a League: typing "91" found Las Vegas zips but
nothing showed WHERE it matched. Built the shared piece
(`src/components/HighlightMatch.tsx`: matched letters highlighted AND bold,
readable without color) and turned it on for Find a League.

Ed wants it on all our search results ("we do a lot of these"). Do it as an
app-wide pass after the open work is finished: find every search results list
(player search, member lookup, LO player management, etc.) and wrap the shown
text in `<HighlightMatch text={...} query={...} />`.
