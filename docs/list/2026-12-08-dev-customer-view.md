---
summary: Developer-only customer view - every organization's activity, to spot who to reward
kind: idea
added: 2026-12-08
checked: 2026-12-08
---

Ed, 2026-12-08, while looking at Find a League's "Most active organizations"
list: the developers (Ed, Jack) want a view of our customers, so we can see
who is most active and perhaps give them benefits later.

Keep it separate from the public list (`src/playerPool/TopOrganizations.tsx`,
`top_player_pools()`), which deliberately shows only name, city and league
count for OPEN pools. A developer view wants every organization (closed too),
player counts, recent activity and time with us, so it needs its own database
function that only developers can call. It can reuse `PoolResultCard` for
display.
