---
summary: Email an invite from any screen - outside a team, it invites to the organization's Player Pool
kind: task
added: 2026-12-22
checked: 2026-12-22
---

Ed (2026-12-22): sending an invite email should work from everywhere. Today
the Email button grays out ("Email invites must be sent from a team
context") anywhere the screen doesn't know the team and captain.

Shape agreed in chat:
- **From a team** (works today): "You've been invited to (team) by
  (captain)"; the link claims the player's spot and history.
- **From anywhere else**: "(Organization) invited you to Rack'em Leagues";
  the link claims the player's history and joins them to the
  organization's Player Pool, so the operator can place them later.
- The Email button never grays out: it picks the team version when it knows
  the team, the pool version otherwise.

Touches `supabase/functions/send-invite` (team optional, organization
context, second email wording), `invite_tokens` (team optional or an
organization column), and `src/components/InvitePlayerModal.tsx`.
