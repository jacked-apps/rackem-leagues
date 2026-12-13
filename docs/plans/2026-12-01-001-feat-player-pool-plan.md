---
title: Player Pool - find an organization, join its pool
status: built, live with its PR (no staging gate, Ed 2026-12-13)
created: 2026-12-01
deadline: live in production before the January 2027 leagues start (Sunday + Tuesday)
---

# Player Pool

**Status:** planned 2026-12-01; built on `feat/org-hopper`. Ed tested it himself on 2026-12-13 and had it turned on in the same pull request, with no staging pause.

## Why

Ed's only LO is starting two new leagues (Sunday and Tuesday) in January, and a
lot of new players are expected. The leagues don't exist yet, so players can't
find a league. They can find the **organization**. Each organization has a
**Player Pool**: the players it can build teams from. That's new people who
asked, people the LO invited, and everyone who has ever played for it.

Part 1 is "I know the LO": the player finds the organization by name or gets
the LO's link. "Near me, I don't know anyone" is a later phase.

Not called a "hopper": the tournament side already uses that word for one
event's sign-up sheet (`bracket_hopper`), which is a different thing.

## Decisions (Ed, 2026-12-01)

- **A pool has a type and an owner:**
  - `organization` type, owned by an organization (Part 1)
  - `tournament` type, owned by a director (after January; replaces `bracket_roster`)
  - `personal` type, owned by a player (later; Ed's friend list idea)

  One pool per owner per type, so a person can have a tournament pool and a
  personal pool without them mixing.
- **Pools are created automatically.** Every organization gets one when it's
  created, and existing organizations get theirs in the migration. A director
  gets one on their first tournament (later).
- **Searching = searching the open pools.** Each pool has an open/closed switch.
  Search looks through open pools and matches their owner: organization name, LO
  name, venue name, city, zip. Each result says what matched. One box, type
  anything, no filters yet. A closed pool never appears in search, but its link
  still works.
- **Organization pools default to OPEN** (Ed: LOs want to grow). The LO can close
  his. Personal pools will default to closed (later). Tell the LO his name
  becomes searchable when this ships.
- **Two ways in, one destination:** search, or the LO's link / QR code. Both land
  on the organization's page with an "Add me to the pool" button. Browsing works
  signed out; joining needs an account.
- **Everyone who has ever played for the organization is in its pool,**
  automatically, with no cutoff. They come from the existing team history (not
  copied). Each shows when they last played.
- **Joining asks:** which nights you can play, what you're looking for (need a
  team / bringing a team / sub only), and an optional note to the LO. The join
  screen says the LO will see your name, phone and email. Which games (8/9/10-ball)
  is left out for now; it's one field to add later.
- **Labels** (text, never color alone; Ed is colorblind). One per person, first
  match wins:
  1. **On a team: Team X (Sunday)**: on a team in an upcoming or active season
     of THIS organization. On two teams it lists both. They stay in the pool;
     only the label changes. A player can be in many pools; each LO sees only his.
  2. **Past player**: the LO hid them.
  3. **Returning**: played before and asked to join again.
  4. **Invited**: joined through the LO's link.
  5. **Prospect**: found the organization in search and asked.
  6. **Previous player**: played before and hasn't asked.
- **Hide / un-hide:** the LO can hide anyone. A "Show hidden" filter shows them,
  and the LO can un-hide from there. A hidden player who asks to join again
  un-hides automatically (Returning).
- **Owner note:** a private note per player that only staff see (Ed).
- **Player opt-out:** a player can leave a pool ("don't contact me"). A previous
  player stays in the history but shows as hidden and opted out.
- **Players without an account** (captain-added stand-ins) appear as previous
  players, marked "no account".
- **Who sees a pool:** all of the organization's staff (owner, admins, league
  reps). Captains are a later phase.

## Units

### U1. Database

Migration (real UTC timestamp):

- `player_pools` (one row per pool):
  - `id`
  - `pool_type`: `organization` | `tournament` | `personal`
  - `owner_organization_id` / `owner_member_id`: exactly one is set, matching
    the type (CHECK)
  - `is_open` (default true; personal pools will default false when they exist)
  - `join_token` (unique; the LO's link)
  - timestamps
  - unique (pool_type, owner)
- `player_pool_members` (one row per player who asked, was invited, or has a
  note / hide):
  - `pool_id`, `member_id`, unique together
  - `source`: `prospect` | `invited` | `previous`
  - `nights` (weekday names)
  - `looking_for`: `need_team` | `have_team` | `sub_only`
  - `player_note`, `owner_note`
  - `hidden`, `hidden_at`, `opted_out`
  - `requested_at`, timestamps
- A trigger creates an organization's pool when the organization is inserted,
  plus a backfill for existing organizations.
- RPCs (SECURITY DEFINER, the boundary because RLS is off in dev):
  - `search_player_pools(q)`: anon-safe. Open pools only. Returns pool id, type,
    owner name, city, and `matched_on`. No contact info.
  - `get_player_pool_public(pool_id | token)`: anon-safe. The owner's name, city,
    venues, and leagues (night + game), plus the caller's own status if signed in.
  - `join_player_pool(pool_id, token, nights, looking_for, note)`: signed-in
    caller only. Upsert. Source is `invited` with a valid token, otherwise
    `prospect` (open pools only). Clears `hidden` and `opted_out`.
  - `leave_player_pool(pool_id)`: the caller opts out.
  - `get_player_pool(pool_id)`: staff only. Member rows union everyone who has
    ever been on a `team_players` row in the org's seasons. Returns label inputs,
    nights, looking_for, notes, last season played, current teams + nights, and
    contact info.
  - `set_pool_member(pool_id, member_id, hidden?, owner_note?)`: staff only.
    Creates a `previous` row for a previous player who has none yet.
  - `set_player_pool_open(pool_id, is_open)`: staff only.
- The label is computed in one pure TS function (`poolLabel.ts`) from those
  inputs, so the rule lives in one place and is unit-tested.

### U2. LO settings: open/closed, the link, the QR code

On the organization page: the open/closed switch (InfoButton explains what's
public when it's open), the pool link with a copy button, and a QR code (reuse
the bracket `JoinQrPoster` pattern).

### U3. Find an Organization (search)

The Home page's "Find a League" placeholder card becomes real and opens
`/find`. It's public. One search box, debounced. Results show name, city and
"matched: venue Sam's Billiards".

### U4. Organization page + "Add me to the pool"

`/pool/:poolId` and `/pool/join/:token` (the link). It shows what the org runs.
Signed out → sign in / register, then come back. Signed in → the questions →
join. Already in the pool → shows your status, lets you change your answers,
or leave.

### U5. The Player Pool screen (LO)

Operator area, one page per organization. Mobile first, like the other operator
lists (see `SectionCard` pages). Each row has name, label, nights, looking for,
last played, contact, and the owner note. Sort by last played or name. Name
search. "Show hidden" filter. Hide / un-hide and edit the note on each row.

### U6. Gate, list, release

- Gate every door with the same `!isProduction` condition: the Home card,
  `/find`, `/pool/*`, the LO settings section, and the pool screen link. Add a
  gated item.
- Ed checks it on staging, then we un-gate. (Done differently: Ed tested it locally and turned it on in the same PR, 2026-12-13.)
- **Production release before January.** Nothing has shipped since v1.12.0
  (2026-11-01), and production deploys need Jack's approval.

## Tests

- DB tests (`src/__tests__/database/`) for each RPC, each including a row it must
  exclude:
  - search skips a closed pool and another type's pool
  - a pool excludes another org's players
  - a non-staff caller is refused
  - a token join is `invited`
  - joining clears `hidden`
  - a new organization gets a pool
  - the type/owner CHECK refuses a mismatch
- Unit tests:
  - `poolLabel` covers every label and the first-match-wins order
  - the search and join pages
- Every test is broken on purpose once and seen to fail.

## Later phases

- tournament pools (move `bracket_roster` onto `player_pools`)
- "near me" search (needs venue coordinates)
- filters (night, game type, distance)
- captains see the pool
- a player "Find a team" view of teams with open spots (the team join flow
  already exists: `/join/:token`)

## Ed's ideas, parked (so they aren't lost)

Ideas Ed raised while brainstorming 2026-12-01. Not in Part 1.

- **Friend list / social connections** (wish list: `docs/list/2026-12-01-friend-list.md`):
  players, LOs, tournament directors, organizations and venues each have
  connections and can see where their friends play. It becomes `personal`
  pools on this same foundation. Needs privacy answers first.
- **Search by venue and zip, then "near me"** for players who don't know anyone.
  Part 1 search already matches venue / city / zip; "near me" is later.
- **Search filters** ("find by X") once there are enough pools to need them.
- **A "My organizations" page for players:** every pool they're in, and their
  teams there. Small; add once Part 1 works if there's time.
- **Which games a player plays** (8/9/10-ball) as a join question, if the
  leagues differ.
