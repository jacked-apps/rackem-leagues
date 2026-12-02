---
title: Organization hopper - find an organization, get on its list
status: planned (not started)
created: 2026-12-01
deadline: live in production before the January 2027 leagues start (Sunday + Tuesday)
---

# Organization hopper

**Status:** planned 2026-12-01, not started. Branch `feat/org-hopper`.

## Why

Ed's only LO is starting two new leagues (Sunday and Tuesday) in January, and a
lot of new players are expected. The leagues don't exist yet, so players can't
find a league. They can find the **organization**. The hopper is a list each
organization keeps of players who might play: new people who asked, people the
LO invited, and everyone who has ever played for it. When the LO builds teams,
he works from the hopper. (Modeled on the tournament hopper in
`src/brackets/paid/`.)

Part 1 is "I know the LO": the player finds the organization by name or gets
the LO's link. "Near me, I don't know anyone" is a later phase.

## Decisions (Ed, 2026-12-01)

- **The hopper belongs to the organization, not a league.** Players can line up
  before any league exists.
- **Two ways in, one destination:** search for the organization, or open the
  LO's link / QR code. Both land on the organization's page with an "Add me to
  the list" button. Browsing works signed out; joining needs an account.
- **Search is one box, type anything.** It matches organization name, LO name,
  venue name, city and zip. Each result says what matched. No filters yet.
- **The LO opts in:** "Let players find my organization" (off by default). When
  it's off, only the link works. LO name and venues become searchable only when
  it's on.
- **Everyone who has ever played for the organization is always in the hopper.**
  There's no cutoff. Each shows when they last played, so the LO can sort by it.
- **Joining asks two things:** which nights you can play (pick days), and what
  you're looking for: need a team / bringing a team / sub only.
- **Labels** (text, never color alone; Ed is colorblind). One per person, first
  match wins:
  1. **On a team: Team X (Sunday)**: on a team in an upcoming or active season
     of THIS organization. On two teams, the label lists both ("Sharks (Sunday),
     Rack Pack (Tuesday)"). They stay in the hopper; only the label changes. A
     player can be in several organizations' hoppers. Each LO sees only his own.
  2. **Past player**: the LO hid them.
  3. **Returning**: played before and asked to join again.
  4. **Invited**: joined through the LO's link.
  5. **Prospect**: found the organization in search and asked.
  6. **Previous player**: played before and hasn't asked.
- **Hide / un-hide:** the LO can hide anyone (label becomes Past player, gone from
  the normal view). A "Show hidden" filter brings them back to view, where the LO
  can find someone by name and un-hide them. A hidden player who asks to join
  again un-hides automatically (Returning).
- **For now, only organization staff see the hopper.** Captains recruiting from it
  is a later phase.

## Units

### U1. Database

Migration (real UTC timestamp):

- `organizations.findable boolean not null default false`
- `organizations.hopper_token uuid not null default gen_random_uuid() unique`: the LO's link
- `player_hopper` table, one row per (owner, member). **Shared design (Ed,
  2026-12-01):** the owner is an organization (`owner_organization_id`) OR a
  single person (`owner_member_id`, for a tournament director), exactly one
  (CHECK). Only organizations use it in Part 1. The tournament directors'
  "past players" (`bracket_roster`) move onto it in a separate PR after
  January. The per-tournament sign-up sheet (`bracket_hopper`) stays separate:
  it's a different thing (walk-ups, paid, seeds, thrown away with the event).
  - unique (owner_organization_id, member_id) and (owner_member_id, member_id)
  - `source`: `prospect` | `invited` | `previous`
  - `nights`: text[] of weekday names
  - `looking_for`: `need_team` | `have_team` | `sub_only` (null for a hidden previous player)
  - `hidden`, `hidden_at`, `requested_at`, timestamps
- RPCs (SECURITY DEFINER, the boundary because RLS is off in dev):
  - `search_organizations(q)`: anon-safe. Only findable orgs. Matches org name,
    owner/staff names, active venue name / city / zip, org city / zip. Returns org
    id, name, city, and a `matched_on` label. No contact info.
  - `get_organization_public(org_id | token)`: anon-safe. Name, city, venues,
    leagues with night and game, LO display name (only when findable or opened by
    token), plus the caller's own hopper status if signed in.
  - `join_organization_hopper(org_id, token, nights, looking_for)`: signed-in
    caller only. Upsert. Source is `invited` with a valid token, otherwise
    `prospect` (only allowed when findable). Clears `hidden`.
  - `get_organization_hopper(org_id)`: org staff only. Rows union every member
    ever on a `team_players` row in the org's seasons. Returns label inputs,
    nights, looking_for, last season played (name + end date), current team +
    night, contact info.
  - `set_hopper_hidden(org_id, member_id, hidden)`: org staff only. Upserts a
    `previous` row for a previous player who has none yet.
- The label is computed in one pure TS function (`hopperLabel.ts`) from those
  inputs, so the rule lives in one place and is unit-tested.

### U2. LO settings: the switch, the link, the QR code

On the organization settings page: a "Let players find my organization" switch
(InfoButton explains what becomes public), the hopper link with a copy button,
and a QR code (reuse the bracket `JoinQrPoster` pattern).

### U3. Find an Organization (search)

The Home page's "Find a League" placeholder card becomes real and opens
`/find`. It's public. One search box, debounced. Results show name, city and
"matched: venue Sam's Billiards".

### U4. Organization page + "Add me to the list"

`/org/:orgId` and `/org/join/:token` (the link). It shows what the org runs.
Signed out → sign in / register, then come back. Signed in → the two questions
→ join. Already in the hopper → shows your status and lets you change your
nights or what you're looking for.

### U5. The hopper screen (LO)

Operator area, one page per organization. Mobile first, like the other operator
lists (see `SectionCard` pages). Each row has name, label, nights, looking for,
last played, and contact. Sort by last played or name. Name search. "Show
hidden" filter. Hide / un-hide on each row.

### U6. Gate, list, release

- Gate every door with the same `!isProduction` condition: the Home card, `/find`,
  `/org/*`, the LO settings section, and the hopper page link. Add a gated item.
- Ed checks it on staging, then we un-gate.
- **Production release before January.** Nothing has shipped since v1.12.0
  (2026-11-01), and production deploys need Jack's approval.

## Tests

- DB tests (`src/__tests__/database/`) for each RPC, each including a row it must
  exclude:
  - search skips a non-findable org
  - the hopper excludes another org's players
  - a non-staff caller is refused
  - a token join is `invited`
  - joining clears `hidden`
- Unit tests:
  - `hopperLabel` covers every label and the first-match-wins order
  - the search and join pages
- Every test is broken on purpose once and seen to fail.

## Later phases

- "Near me" search (needs venue coordinates)
- filters (night, game type, distance)
- captains see the hopper
- a player "Find a team" view of teams with open spots (the team join flow
  already exists: `/join/:token`)

## Ed's ideas, parked (so they aren't lost)

Ideas Ed raised while brainstorming 2026-12-01. Not in Part 1.

- **Friend list / social connections** (wish list: `docs/list/2026-12-01-friend-list.md`):
  players, LOs, tournament directors, organizations and venues each have
  connections and can see where their friends play. The hopper table is built
  so it can grow into this. Needs privacy answers first.
- **Search by venue and zip, then "near me"** for players who don't know anyone.
  Part 1 search already matches venue / city / zip; "near me" is later.
- **Search filters** ("find by X") once there are enough organizations to need them.
- **One hopper shared by LO and tournament director:** the table is built for it
  now; moving `bracket_roster` onto it is a PR after January.
- **A "My organizations" page for players:** every organization they're in the
  hopper of, and their teams there. Small; add once Part 1 works if there's time.
