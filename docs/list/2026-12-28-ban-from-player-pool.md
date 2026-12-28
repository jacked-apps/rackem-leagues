---
summary: Let an operator ban one specific person from their organization's Player Pool
kind: task
added: 2026-12-28
checked: 2026-12-28
---

Ed, 2026-12-28: anyone in an organization can show its QR code, and anyone who
scans it can join the Player Pool. That's on purpose: an organization (and
Rack'em) wants as many people available to play as possible. Restrictions come
later.

The one restriction Ed wants eventually: an operator can ban a specific person,
individually and for a reason, so that person can't join (or rejoin) the pool
through the QR code, the link, or search.

Today: the pool link (`/pool/join/<token>`) works for open and closed pools
(`join_player_pool` in `supabase/migrations/20261202011544_player_pool_public_rpcs.sql`).
Operators can hide a pool member (`set_pool_member`), but a hidden person can
rejoin: joining clears the hide.

To build: a ban on the pool member row (with the reason and who set it) that
`join_player_pool` refuses with a plain message, and a Ban / Unban action on the
operator's Player Pool page.
