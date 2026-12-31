# Complete Project Table of Contents

> **Purpose**: Comprehensive index of EVERY file in this project for quick navigation and organization analysis
> **Maintenance**: Update this file whenever you create, move, rename, or delete ANY file or folder

---

## 📋 Quick Navigation

- [Project Root Files](#-project-root-files)
- [Documentation](#-documentation)
- [Configuration Files](#%EF%B8%8F-configuration-files)
- [Memory Bank](#-memory-bank-project-intelligence)
- [Database Schema & Migrations](#-database-schema--migrations)
- [End-to-End Testing (`/tests/e2e/`)](#-end-to-end-testing-testse2e)
- [Source Code (`/src`)](#-source-code-src)
- [Reference Code](#-reference-code)
- [Build & Distribution](#-build--distribution)
- [Known Issues](#%EF%B8%8F-known-duplicates--issues)

---

## 📁 Project Root Files

### Core Documentation

| File | Purpose | Status |
|------|---------|--------|
| `README.md` | Project overview and setup instructions | Active |
| `CLAUDE.md` | Claude Code AI assistant instructions for this project | **CRITICAL** - Always read |
| `TABLE_OF_CONTENTS.md` | This file - complete project index | **UPDATE ON EVERY FILE CHANGE** |
| `RESTRUCTURE_PLAN.md` | Current app reorganization plan | Active (app-restructure branch) |
| `secretweapon.md` | One-line invocation pointer for the League Intake Agent | Type "read secretweapon.md" in Claude Code anywhere in repo → loads the intake-agent persona and starts the LO intake conversation |

### Feature Plans & Specifications (Active)

| File | Purpose | Status |
|------|---------|--------|
| `MVP_FEATURE_LIST.md` | Minimum viable product feature list | **Active - MVP tracker** |
| `LIST_FOR_JACK.md` | Design and styling tasks for Jack | **Active - UI/UX improvements** |
| `LIST_FOR_ED.md` | The short list for Ed: one line per item under Now / Next / Later / Wish list / Gated, each linking its detail | **Active** — rules in `CLAUDE.md` ("The list"); kept matched to `docs/list/` by `listForEd.test.ts` |
| `docs/list/` | One small file per list item (`YYYY-MM-DD-slug.md`): flat frontmatter (summary, kind, added, checked, optional owner) plus the detail | Deleted with its line when the item is finished |
| `PRE_LAUNCH_CHECKLIST.md` | Single source of "must do before production go-live" | **🚨 GATE** — RLS pass + auth email-confirmations + passwordless go-live items |

### Reference Documentation Folder

| Location | Purpose | Notes |
|----------|---------|-------|
| `/docs/` | **Domain knowledge & business rules** | Reference material about pool league systems |
| `docs/BCA_HANDICAP_SYSTEM.md` | BCA handicap system documentation | Official BCA handicap rules and calculations |
| `docs/CUSTOM_5MAN_HANDICAP_SYSTEM.md` | Custom 5-man handicap system | Proprietary handicap system for 5-man format |
| `docs/file-split-backlog.md` | Ranked do-one-at-a-time list of files worth splitting (single-responsibility, not line count) | Refactor backlog from the 2026-06-06 sweep; each is a behavior-preserving PR |
| `docs/guides/captain-onboarding-guide.md` | Long-form, hand-holdy captain how-to for the link-share onboarding (copy message → paste → send → wait → approve). Source for the in-app `InviteHelpContent` popup; train-the-trainer reference | Active guide; foundation for a future wizard/video |
| `docs/guides/invite-request-system.md` | **The Invite request system** (Ed 2026-12-28): how a team gets built. One join link per team; every invite option (QR, ready-to-send message, bare link) hands it out; no app email (shared mailbox limits); the player asks, the captain adds or declines. Written for us and captains | Active; source for `InviteHelpContent` |
| `docs/audits/2026-10-28-tiebreaker-audit.md` | **Phase 3 tiebreaker audit (read-only)** — what the tiebreaker reads/writes vs the agreed rule; finds that `locked` is a flag with no DB enforcement and four unguarded lineup writers live in `MatchLineup.tsx` | Investigation only, no fix; recommends a brainstorm before Phase 4 |
| `docs/audits/2026-11-17-data-layer-fakes-triage.md` | **Tests that fake the database — keep / convert / delete** for all 72 faking files (2 convert, 1 delete, 2 trim), the new real-DB tests still needed, and the coverage plans from the four deleted `describe.skip` placeholders | |
| `docs/audits/2026-11-04-list-for-ed-migration.md` | **LIST_FOR_ED migration audit** — every old section checked against main: dropped (with evidence), gated, or kept with a proposed group | Dated snapshot, never maintained |
| `docs/brainstorms/2026-10-28-tiebreaker-requirements.md` | **Tiebreaker requirements** — the anti-sandbagging rule (winning team’s 3 players each get a win, losing team nothing) and the CORRECTED finding that the rule is live today, produced by overwriting all three tiebreak games | Requirements agreed and planned; forward-only, no backfill |
| `docs/brainstorms/2026-11-04-tracking-docs-requirements.md` | REQUIREMENTS for replacing the TOC and reshaping LIST_FOR_ED so both stay true | TOC → a `CLAUDE.md` "start from the closest existing screen" rule + model-screen table (test keeps its paths real), a required "Model screen:" line in every UI plan, a one-screen folder map; delete the TOC + COMPONENTS_INDEX drift. Per-folder READMEs decided AGAINST. LIST_FOR_ED → a short list grouped Now (≤3, Ed curates) / Next / Later / Wish / Gated, each line linking to a plan doc or an item file; finished = deleted; "what is next?" re-checks Now+Next against main; audit of the 33 sections, Ed approves. Two plans, LIST_FOR_ED first |
| `docs/plans/2026-11-01-001-fix-whats-new-zero-step-release-plan.md` | **What's New ships itself** — the stamp runs inside Jack's existing `npm version` (zero new steps for him), one file per note so PRs never conflict, release PRs always pass the check | BUILT on `fix/whats-new-zero-step-release` |
| `docs/plans/2026-11-01-003-fix-team-bonus-playoffs-plan.md` | **Team handicap bonus: off in playoffs, one formula everywhere** — the home-team bonus is applied in playoff matches (must not be; fix before next season), and the lineup screen and match setup use two copies of the math that disagree for `reduced` / `none` leagues | NOT STARTED — next project, on `fix/team-bonus-playoffs` |
| `docs/plans/2026-11-01-002-feat-menu-favorites-plan.md` | **Grouped menu + player favorites** — sidebar and phone drawer read ONE list of entries (fixes their drift); My Match open on live/today, Favorites, Extras + Info folds, Operator Reports only when pending; then stars saved to the account (`members.nav_favorites`) | IN PROGRESS on `feat/menu-favorites` — Units 1–3 built; Unit 4 (remaining docs/tests) left |
| `docs/plans/2026-10-28-001-feat-tiebreaker-record-plan.md` | **Tiebreaker-as-its-own-record plan** — 7 units; a tie writes a parallel mini-match record so match lineups are never unlocked. REVISED after a 4-persona document review caught two P0s: the anti-sandbagging rule is LIVE (not off), and the lineup unlock is a signal three other paths depend on | IN PROGRESS on `feat/tiebreaker-record` (Unit 1 built); handicap work IN scope |
| `docs/audits/2026-10-28-duplicate-week-14-findings.md` | **Phase 6 duplicate “Week 14” findings** — week numbers used to be stored text written by two disagreeing counters; already fixed by derived labels (shipped v1.8.0, after the season was built) | Investigation only; past data left as-is by Ed, no guard needed |
| `database/maintenance/diagnose-lineup-handicap-change/` | **READ-ONLY diagnostic (3 steps + README)** — why a match’s lineup handicaps changed; step 2 reads the swap audit columns to separate a legitimate player swap from an untracked lineup-screen edit | Companion to the Phase 3 tiebreaker audit; run one file at a time in Studio SQL Editor |
| `docs/archive/LEAGUE_MANAGEMENT_PLAN.md` | League management system architecture | System hierarchy and database schema |
| `/docs/league-system/` | **Modular Scoring System framework — LOCKED canonical docs** | 9-Module architecture (Handicap Systems, Handicap Mechanisms, Points System, Win Calculator, Threshold Charts, Team Geometry, Match Format, Pairings Generator, Tiebreak System); LOCKED per Principle 7 gate procedure |
| `docs/league-system/PRINCIPLES.md` | 10 architectural principles + 4 Module kinds + composition patterns | **LOCKED** — edits require explicit Principle 7 unlock invocation |
| `docs/league-system/README.md` | 9-Module catalog + classification walkthrough + cheat-sheet | **LOCKED** |
| `docs/league-system/concept-analogies.md` | Lens mapping locked concepts → programming primitives (Module=component, Threshold=state setter, Trigger=if/then, per-game allocator=reducer…); flaw-detector for cold reads | **LOCKED** |
| `docs/league-system/revision-protocol.md` | How to safely revise a LOCKED doc: v2-draft-alongside, surgical-diff, plan-as-validation-gate, 3-cold-read ratification; companion to Principle 7 | Active process doc |
| `docs/league-system/implementation-status.md` | Unlocked sidecar holding code references + build-status extracted out of the LOCKED design docs (per PRINCIPLES § 6); one section per module, editable as code moves without an unlock | Living status sheet |
| `docs/league-system/intake-agent-prompt.md` | Persona prompt for the League Intake Agent (translates LO league descriptions to the modular framework) | Active tool — onboarding new LOs |
| `docs/league-system/intake-agent-howto.md` | Step-by-step ops how-to for running the intake agent | Active tool |
| `docs/league-system/modules/` | **Per-Module blueprints (9 Modules + variant pages)** | All LOCKED |
| `docs/league-system/modules/handicap-systems/` | Handicap Systems Module (README + 4 variants: percentage, fargorate, points, skill-level) | LOCKED |
| `docs/league-system/modules/handicap-mechanisms/` | Handicap Mechanisms Module (README + 3 variants: extra-games, start-points, race-length-adjustment) | LOCKED |
| `docs/league-system/modules/points-system/` | Points System Module (README + variants; + **trigger.md** canonical Trigger model) | README + trigger.md LOCKED |
| `docs/league-system/modules/win-calculator.md` | Win Calculator Module — metric precedence stack + Tiebreak System trigger model | LOCKED |
| `docs/league-system/modules/threshold-charts/` | Threshold Charts Module (README + 5 variants: 3v3-games-needed, 5v5-games-needed, race-points, race-percentage, fargo-formula) | LOCKED |
| `docs/league-system/modules/team-geometry.md` | Team Geometry Module — lineup_size + max_roster_size + game_generation | LOCKED |
| `docs/league-system/modules/match-format.md` | Match Format Module — pairing_format + race_length | LOCKED |
| `docs/league-system/modules/pairings-generator.md` | Pairings Generator Module — chain pattern (pair generation + game ordering + break/rack assignment) | LOCKED |
| `docs/league-system/modules/tiebreak-system/` | Tiebreak System Module (README + 4 Mechanism stubs: coin-flip, roshambo, human-pick, mini-match) | LOCKED |
| `/docs/brainstorms/` | **CE brainstorm requirements docs** | Output of `/compound-engineering:ce-brainstorm` |
| `docs/archive/brainstorms/official-rulebook-reader-requirements.md` | Requirements for the Official Rulebook Reader feature | Branch 1 of the rules-feature family |
| `docs/archive/brainstorms/e2e-test-infrastructure-requirements.md` | Requirements for the Playwright E2E scaffolding (foundation seed + factories + multi-user auth + demo mode) | Active branch `feat/e2e-test-infrastructure` |
| `/docs/plans/` | **CE implementation plans** | Output of `/compound-engineering:ce-plan` |
| `docs/archive/plans/2026-04-17-001-feat-official-rulebook-reader-plan.md` | Implementation plan for the Official Rulebook Reader | 6 units, active branch `feature/official-rulebook-reader` |
| `docs/archive/plans/2026-04-27-001-feat-e2e-test-infrastructure-plan.md` | Implementation plan for the E2E scaffolding | 10 units (8 in v1 scope), active branch `feat/e2e-test-infrastructure` |
| `docs/archive/brainstorms/header-mobile-rework-requirements.md` | Requirements for the global header & navigation rework | Slim sticky header, hamburger drawer with per-org operator shortcuts, drawer-internal badges |
| `docs/brainstorms/modular-league-system-requirements.md` | Requirements for fully modular league configuration | Deprecates `5_man`/`8_man`; any-combo support; 3-layer threshold strategy; supersedes April 18 modular-handicap-scoring doc |
| `docs/archive/brainstorms/lineup-to-scoring-transition-requirements.md` | Requirements for the lineup → scoring transition stability fix | 7-defense architecture; supersedes cache/recovery aspects of the prior race-condition brainstorm; closes LIST_FOR_ED #21/#22 |
| `docs/archive/brainstorms/unified-scoreboard-requirements.md` | Requirements for collapsing 4 scoreboards to 1 + tiebreaker | Schema-derived display hints (escape hatch), mobile-first compact mode, "stadium not sportsbook" focus; depends on PR #98 merge |
| `docs/brainstorms/2026-05-24-live-scoring-resilience-requirements.md` | Requirements for robust multi-device live scoring (connection resilience + concurrency correctness) | Invisible-robustness north star; hold-and-send taps; many-eyes confirm/deny with captain backstop; smoke-detector-not-judge; branch `docs/live-scoring-resilience-brainstorm` |
| `docs/archive/brainstorms/modular-handicap-scoring-requirements.md` | Original requirements for the modular handicap/scoring system | Superseded by `modular-league-system-requirements.md` |
| `docs/brainstorms/placeholder-player-improvements-requirements.md` | Requirements for the placeholder-player lifecycle (merge / archive / undo-merge) | Drove the 23-migration `20260422` PR series |
| `docs/archive/brainstorms/league-house-rules-requirements.md` | Requirements for org-level house rules with per-league opt-out | Foundation of the `house_rules` table + `ignore_org_house_rules` flag |
| `docs/archive/brainstorms/lineup-race-condition-fix-requirements.md` | Requirements for fixing the lineup → scoring race condition | Predecessor to `lineup-to-scoring-transition-requirements.md` |
| `docs/archive/brainstorms/team-deletion-cascade-fix-requirements.md` | Requirements for fixing the team-deletion cascade behavior | Drove the cascade→restrict migration |
| `docs/archive/brainstorms/2026-04-21-messaging-system-overhaul-findings.md` | Findings phase of the messaging overhaul investigation | Inputs to the Phase 1 plan |
| `docs/brainstorms/2026-04-21-messaging-system-overhaul-requirements.md` | Requirements for the messaging system overhaul | Backbone of the Phase 1 plan |
| `docs/brainstorms/2026-08-18-message-push-notifications-requirements.md` | Requirements for standalone message push notifications (scoped extraction of the overhaul's Phase 2) | Ship-loud-first Web Push; controls deferred to v2 |
| `docs/archive/brainstorms/2026-04-29-dark-mode-requirements.md` | Requirements for dark-mode toggle support | Drove the dark-mode plan |
| `docs/archive/brainstorms/2026-04-30-navigation-ia-overhaul-requirements.md` | Requirements for the navigation IA overhaul | Drove PR #124 (MemberLayout / AppSidebar / BottomTabBar / AppDrawer) |
| `docs/brainstorms/2026-05-05-scoring-modal-rework-requirements.md` | Requirements for the scoring-modal plumbing rework | Drove the scoring modal refactor |
| `docs/archive/brainstorms/2026-05-16-modular-scoring-system-viability-requirements.md` | Viability-stage brainstorm for the modular Scoring System framework | "Works, not perfect" v1 standard established |
| `docs/archive/brainstorms/2026-05-17-modular-scoring-system-comparison-requirements.md` | Compare-stage brainstorm — verdict to ship modular framework | Drove the locked-docs framework adoption |
| `docs/brainstorms/2026-05-17-tie-resolution-ownership-requirements.md` | Captured architectural direction for Win Calc metric stack + Tiebreak System | Drove the locked-doc edits + new Tiebreak System Module (#9 in catalog, replacing dissolved Standings & Tiebreakers) |
| `docs/brainstorms/2026-09-08-coin-flip-component-requirements.md` | Reusable coin flip: two participants in, one winner out; knows nothing about matches, leagues, breaks or ties | Planned (`docs/plans/2026-09-08-001-...`) |
| `docs/brainstorms/2026-05-21-lo-primitive-naming-layer-requirements.md` | Naming/identity layer for LO-built primitives — locks the internal-name / display-name / description / label glossary; mirror is workshop-authoring-only | Design (future workshop); NOT locked canon |
| `docs/brainstorms/2026-05-21-scoreboard-module-design-requirements.md` | ROUGH: scoreboard = slots per side filled by modules that read the state bag + render labeled values; LO-customizable; stress-tests the naming layer | Rough draft — Ed's idea, to flesh out |
| `docs/brainstorms/2026-05-28-operator-help-system-requirements.md` | Phased operator-facing help: glossary data source + GlossaryInfoButton wrapper + InfoButton coverage on operator wizards (Phase 1); persistent Help button + Walkthroughs/Concepts (Phase 2, evidence-gated) | L3 of the four-layer doc model; adds alias/synonym layer for operator vocabulary collisions |
| `docs/brainstorms/2026-05-29-live-match-jumpin-requirements.md` | Requirements for the "My Match" live-match jump-in shortcut (bottom-nav tab + drawer section) | One-tap into live match; bottom-nav state machine (live → scoring / no-live → `/live` scoreboards); drawer section mirrors AppDrawer OperatorSection (flat-when-1 / list-when-2+ / hidden-when-empty); `/my-match` page deferred to future Upcoming Matches brainstorm; multi-live swap delegated to scoring gear (PR #157); branch `chore/safe-meantime-work` |
| `docs/archive/brainstorms/2026-05-25-pairings-generator-extraction-requirements.md` | Pairings Generator (Module #8) v1 extraction — one Module slot, three internal stages; lineups in, player-id-tagged GameSlot[] out (matches canon); today's RR algorithm only, no preferences/workshop work; output shape variant-agnostic for future race-mode etc. | Planned (`docs/plans/2026-05-25-001-...`) |
| `docs/brainstorms/2026-05-28-passwordless-sign-in-requirements.md` | Requirements for one-door, code-based passwordless sign-in (email OTP + Google/Facebook; passwords kept but demoted) | Companion to the onboarding cold-start brainstorm; built first to dissolve the join-token-survival problem; branch `docs/passwordless-auth-brainstorm` |
| `docs/brainstorms/2026-05-28-player-onboarding-cold-start-requirements.md` | Requirements for new-league cold-start player/captain onboarding — the share→self-claim→approve cascade (persistent team join link + captain approve gate) | Resolved decisions captured; passwordless is the build-first companion; plan = `2026-05-29-001` |
| `docs/brainstorms/2026-06-02-lineup-swap-recalibration-requirements.md` | Requirements for mid-match player swap with full match recalibration | Universal opponent-approval (no per-system branches); single `recalibrateMatchAfterSwap` operation that re-runs SystemModule-dispatched prep math + cascades unplayed games + re-tallies totals via existing `updateMatchRunningTotals`; fixes existing `recalculateMatchThresholds` handicap-type heuristic leak; branch `feat/lineup-swap-recalibration` |
| `docs/brainstorms/2026-06-14-bye-not-a-real-match-requirements.md` | Requirements: a bye matchup is not a real match — exclude it from table assignment + block the bye-side team from the lineup page | Both fixes route through the existing `hasTwoRealTeams()` definition; completes the 2026-06-09 bye design; auto-forfeit sweep already done; branch `feat/bye-not-a-real-match` |
| `docs/brainstorms/2026-06-04-per-game-allocator-workshop-requirements.md` | Workshop for LO-authored per-game allocator variations (modules-as-data first application) — DB-row variations + per-league pointer + swap point in `pickPointsSystem`; engine already supports fixed/range/formula, only the workshop pipeline is missing | SUPERSEDED 2026-06-04 by the building-framing brainstorm below; this one jumped to feature design before locking the foundational picture. Kept for history |
| `docs/brainstorms/2026-06-04-scoring-system-workshop-building-requirements.md` | Foundational framing: Scoring System Workshop is a BUILDING with one work room per module type; build room-by-room starting with the per-game point allocator; two non-negotiables (lineup/scoring page renders + per-game W/L recording survives any variation failure) | Foundation for all subsequent Scoring System workshop plans; branch `feat/per-game-allocator-workshop` |
| `docs/brainstorms/lo-manual-match-scoring-requirements.md` | Requirements for LO manual match scoring (enter a played-on-paper match from blank) | Two-phase Setup→Entry page; reuses engine/recompute/scoreboard/modal + thin LO dual-slot write+finalize; v1 enter-from-blank only; based on many-eyes stack (PR #157) |
| `docs/brainstorms/lo-match-review-and-correction-requirements.md` | Requirements for LO view/edit of an ALREADY-scored match (take-over/adjust; dispute adjudication) | Operator-authoritative; per-game confirmer-audit (official + "+N others"); solo vacate-and-rescore appends operator override row + optional reason; explicit completed→reopen→re-finalize lifecycle; roster-identity fixes → v3; stacks on v1 (PR #167) |
| `docs/brainstorms/2026-06-12-team-page-schedule-refinement-sketch.md` | SKETCH (not full requirements) — team-page declutter (split glance/play from Manage Team; captain overload) + schedule refinement, done "with click-through in mind" | Deliberately deferred until "My Match" ships (My Match lifts the fast-path duty off these pages); full `/compound-engineering:ce-brainstorm` after that. Sibling to the 2026-05-29 My Match doc |
| `docs/brainstorms/2026-06-14-schedule-matchup-decoupling-requirements.md` | Requirements for decoupling the schedule (dated typed slots: regular/blackout/playoffs) from matchups (chart owns round order); derive week numbers from regular-week position instead of storing `week_name` — kills the week-numbering drift/collision bug class | Three week types (season_end_break folds into blackout "Week Off"); blackout label needs `week_name→label` backfill; control-flow-vs-display sweep; load-bearing invariant = regular dates monotonic in chart order |
| `docs/brainstorms/2026-09-04-tournament-paid-foundation-requirements.md` | Requirements for the Tournaments PAID-tier FOUNDATION (roadmap #1) — real players on `member_id`, organizer roster, QR/link/search self-add → hopper → official list, tier-gate "Premium features" checklist + $0 `PaymentCardForm` checkout, reusable saved setup | Player-run (no org); tournaments DISPOSABLE (only setup/roster/run-count persist); walk-ups = tournament-scoped (NOT app placeholders, no merge-code changes); scoring/handicap/money/venue = forward hooks; future idea: Tournament Series (~#8) |
| `docs/brainstorms/2026-09-08-self-scoring-primer.md` | PRIMER (not the brainstorm) for **self-scoring / individual races** — hands a fresh session Ed's stated vision, the five verified code findings, and the open questions, so the `/ce:brainstorm` doesn't restart from scratch | Feature is BOTH tournament + league (individual-race leagues MUST be covered, not ported later); break order is an existing Pairings dial with an extension point; `match-format` already has `race_to_n`; confirmation system is built but keyed on member ids (walk-ups have none); scoring room `ScoreMatch.tsx` is team/lineup-shaped |
| `docs/brainstorms/2026-09-10-game-room-requirements.md` | SUPERSEDED (2026-09-16) — the first game-room brainstorm: two members, challenge-from-profile, event log with room-enforced per-event confirmation, server-decided outcomes | Kept for the reasoning; three ideas carried into the 09-16 doc |
| `docs/brainstorms/2026-09-16-game-room-requirements.md` | REQUIREMENTS for the **Game Room** — a generic, perishable, multi-phone container that games plug into. Games bring their own tables (each with `room_id` cascade + published + full replica identity); the room subscribes from a list on the room row and invalidates `['room', roomId, table]`; presence is rows with a heartbeat; seats derived from members present × 4; free = same room with the door shut (no channel); wipe on new game; room is the future foundation for tournament self-scoring (R4 is a fence, not a wall). First tenant: the two-phone coin flip. Reviewed by 4 personas 2026-09-16 | Interim host gate = `members.role` in (league_operator, developer); Ed is designing a one-row-per-hat designations table separately |
| `docs/brainstorms/2026-11-17-trustworthy-tests-requirements.md` | REQUIREMENTS for **trustworthy tests** (after Sikkema's "Your AI Tests Are Probably Lying to You") — CI machine guards (query change without a real-DB test, new skips, test files no project runs), every test proven able to fail with the break kept in the PR, real-DB query tests with exact values, data-layer fakes (client + query/hook layer) triaged keep/convert/delete, mutation testing on scoring + handicap TS checked against real league results, and plain-language results for Ed (CI-sourced counts + what each test protects) instead of watching runs | Motivated by My Stats shipping a broken query with green tests; machines check, Claude reports; NO AI test-reviewer checklist, NO coverage % target, NO rewrite of all 392 files |
| `docs/brainstorms/2026-11-03-room-race-requirements.md` | REQUIREMENTS for the **Room Race** — the existing race engine played inside a Game Room as its second game: 2 screens (host + invitee are the players), no setup, base race 5 + winner-breaks as variables, set/confirm "Who breaks?", strict confirm only, simple name + `n / goal` scoreboard, last game's confirm ends it, Rematch | Same race everywhere (tournament = bracket sends 2 invites); race sits beside the room, not inside it; scoreboard rebuild + official-result step deferred |
| `docs/plans/2026-09-16-001-feat-game-room-plan.md` | PLAN for the Game Room (Deep, 7 units in 4 phases): A) `rooms` + `room_phones` schema/RPCs/publication + pg_cron sweep; B) data layer + guest identity (Supabase anonymous sign-in, `isLoggedIn` excludes anonymous), `useRoomRealtime` over the table list, room screens + game registry; C) two-phone coin flip (server-decided face via `throw_room_coin`, frozen call via `call_room_coin`, controlled `CoinFlip` props); D) non-prod gate + doors + docs. Reviewed by 3 personas 2026-09-16, 44 fixes applied; then guests changed to registered-members-only (no anonymous sessions) | Acceptance boundary: room = `src/rooms/**` minus `games/**` + the RPCs; Ed's race plugs in after with zero room changes |
| `docs/plans/2026-11-17-001-feat-trustworthy-tests-plan.md` | PLAN for **trustworthy tests** (10 units, 4 phases): 1) query-change CI guard (real #277 diff must fail; waivers printed by CI) + extract pure scoring glue + read-only anonymised fetch of the real 2026 Sunday 9-ball season + replay test (hash-pinned expected values); 2) break-test rule + PR results template, skip/orphan/early-return guards, CI-sourced counts + removed-test report; 3) local Stryker mutation testing on scoring/handicap TS with plain-language summary; 4) data-layer-fake triage list, skipped groups wired up or deleted | Status: not started. Mutation CI deferred. Origin `docs/brainstorms/2026-11-17-trustworthy-tests-requirements.md` |
| `docs/plans/2026-12-01-001-feat-player-pool-plan.md` | PLAN for the **Player Pool** (6 units): `player_pools` (type organization / tournament / personal + owner, open by default, join link) + `player_pool_members` (source, nights, looking for, player + owner notes, hidden, opted out); auto-created per organization; one-box search over open pools (org / LO / venue / city / zip); public org page with "Add me to the pool"; LO pool screen with labels (On a team / Past player / Returning / Invited / Prospect / Previous player); everyone who ever played is in it | Status: built; turned on in the same PR (Ed, 2026-12-13: no staging pause). Deadline: live before the January 2027 Sunday + Tuesday leagues |
| `docs/plans/2026-12-22-001-feat-onboarding-overhaul-plan.md` | PLAN for the **onboarding overhaul** (Ed 2026-12-22, ahead of forfeits): map of every way into a team today, then 18 fixes in three phases (fast and easy; most valuable, e.g. email-invite sign-up, join-request alerts, captain links that claim directly, auto-match to placeholders, invite from anywhere, pool to team, player-teams lookup; the rest) | In progress |
| `docs/plans/2026-11-03-001-feat-room-race-plan.md` | PLAN for the **Room Race** (8 units): merge race branch + main into feat/room-race; room host gate → Host designation, retire the sweep, per-owner room cap; `start_race` becomes propose/confirm; room-owned `room_races` link (open-once under lock, Run it back, `owns_race` trigger deletes casual races with the room); `ScoringDialog.hideExtras`; Race room game (`src/rooms/games/race/`, `defaultSettings`, shared `useHiddenRelease` + race SUBSCRIBED catch-up); Delete from the Rooms list; gates + docs. Reviewed by 2 personas 2026-11-03, fixes applied | Schema goes live on merge; only the UI is gated |
| `docs/brainstorms/2026-09-09-self-scoring-requirements.md` | REQUIREMENTS for **self-scoring individual races** (successor to the primer) — the race as a standalone primitive (per-side goal numbers, games APPENDED never pre-created, gated on "all confirmed and no goal met"), its own storage with parents pointing AT it, a second smaller scoring room reusing the prop-driven confirmation layer, who-may-score stored as a LIST, **three kinds of human** (A registered / B phone+ticket / C no phone — once a ticket counts as identity the scoring layer stops caring which), scanning the QR issues a ticket BEFORE any name is typed, an organizer **Validate** action giving a large single-use 6-digit code that binds a walk-in's ticket to a name he typed in, a match going **in progress is what creates its race**, and a new "Scoring" setup tab (break rule / race + game per bracket side / single-player policy / advance policy, the last two sharing one three-position shape) | Acceptance test = the SAME race runs a league night of N individual races (no port later); `matches` needs season_id + season_week_id so fake-teams-of-one is dead; `ScoreMatch.tsx` + `match_games` NEVER edited; auto-advance is safe because `reopen_bracket_match` exists; notifications / venue-tables / handicap races / modular scoreboard all OUT of scope |
| `docs/plans/2026-09-09-001-feat-self-scoring-individual-races-plan.md` | PLAN for self-scoring individual races — 11 units in five phases, opening with a **league-night walkthrough before the schema exists** (R32's acceptance test run while its output can still change columns for free), then the race primitive standalone, identity, bracket integration, the Scoring tab, and the room | Two P0s the review caught: new `public` tables are born **anon-WRITABLE** via baseline DEFAULT PRIVILEGES (so the race tables need explicit REVOKE, and tickets live in a non-exposed schema), and the automatic advance must run in a **nested caught block** because `advance_bracket_winner` RAISEs — otherwise a rollback eats the rack a player just confirmed. Also: reopen writes to THREE matches (winner, loser-drop, grand-final reset); `add_late_entry` PERFORMs reopen and discards its result; `deriveDissents` silently drops rows whose `side` isn't 'home'/'away' |
| `docs/plans/2026-09-09-002-league-race-walkthrough.md` | PARKED LEAGUE REFERENCE — **not scope, and no tournament unit depends on it.** One league night walked against the designed race to answer one narrow question: is the race primitive being built in a shape a league could never reuse? **It passes** | The self-scoring plan is SOLELY tournaments; the league is not "the race, five times" — lineup sequencing, league scoring and non-predetermined matchups are their own much larger effort (Ed, 2026-09-10). One carry-forward, now in Unit 9: the room is addressable PER RACE and assumes no single race exists, because a league night is several at once. Everything else here is a note to a future league brainstorm |
| `docs/brainstorms/2026-09-16-member-designations-requirements.md` | REQUIREMENTS for **designations + organization permissions** — replacing the single-value `members.role` enum. Splits "role" into TWO FAMILIES: a *designation* describes the PERSON (developer, host, tournament organizer, venue owner, **may own an organization**) and gets a grant record with granted/ends/source/granted-by; a *permission* says what someone may DO and WHERE (primary owner, admin, scoped staff, captain) and lives in the relationship table it already has. **The central rule: code asks `can(member, action, scope)`, never `isOperator()`** — roles become bundles, so splitting a role later touches ZERO call sites. Org staff gets an OPTIONAL LEAGUE SCOPE (empty = all leagues = "a league operator is staff with total access"); ONE primary owner, transferable, never ownerless. Org staffing is RESOLVED live, never mirrored into a grant row (a stored derived row would relocate the bug, not fix it). `developer` = master key with a VISIBLE indicator. `members.role` DROPPED; RLS moves to one plpgsql `STABLE` `search_path`-pinned helper | **BUILT IN TWO PHASES.** Phase 1 (now) = permissions + designations + drop the column; Phase 2 (when something is actually sold) = expiry/renewal/billing boundary, because on merge day NOTHING can expire (host + TO don't exist, developer + org-ownership never expire). Timing: the RLS pass is a pre-launch blocker and policies reference `members.role` — run this FIRST or those policies get written twice. NO OpenFGA/Zanzibar (hierarchical scoped RBAC). Expiry checks at the START of an activity, and L3 makes that a CONTRACT on consumers (bounded lifetime + completion event) or "buy one month, stay open" defeats the paywall. Stale card may NOT revoke anything — nag off `organizations.expiry_month/year`. **`league_operators` does NOT exist** (no migration creates it; replaced by `organizations` + `organization_staff`); `database/schema_dump.sql` is STALE. Motivating bug: `addOrganizationStaff` flips `members.role` and hand-flips it back |
| `/docs/plans/` | **CE implementation plans** | Output of `/compound-engineering:ce-plan` |
| `docs/plans/2026-09-04-001-feat-tournament-paid-foundation-plan.md` | Implementation plan for the Tournaments PAID-tier FOUNDATION (roadmap #1) — 10 units / 4 phases (A tier gate + paid backbone, B identity registered-link/walk-up, C roster+hopper+self-add, D setup + run-count) | Reviewed by 7 personas + reshaped with Ed; tournaments disposable; walk-ups tournament-scoped (no shared-merge surgery); builds on free-tier (now in main); **Phase A BUILT (A1–A3)** — schema + per-player `payment_methods` card-on-file + reusable `PaymentMethodSetup` + create-page Premium-features checklist ($1 each/$5 cap) + $0 charge-at-checkout seam ("Start & pay $X"); branch `feat/tournament-paid-foundation` |
| `docs/plans/2026-06-14-001-refactor-schedule-matchup-decoupling-plan.md` | Implementation plan for the schedule ⇄ matchup decoupling (derive week numbers from regular-week position, drop stored `week_name`) | 7 units in 3 deploy-ordered phases (A read-paths+sweep / B backfill-labels-to-`notes`+collapse `season_end_break`→blackout / C drop `week_name`) + docs unit; live-season-safe (run controlled renumber SQL before Phase A; monotonic-date invariant gate; grep-gate reader inventory); origin `2026-06-14-schedule-matchup-decoupling-requirements.md`; implement on a branch off fresh main (this work predates it) |
| `docs/plans/2026-08-18-001-feat-message-push-notifications-plan.md` | Implementation plan for v1 loud-first message push notifications (Web Push); hardened after a 5-persona review | 8 units: `push_subscriptions`+`members.push_enabled`, VAPID+dispatch-shared-secret, deep-link `messages/:conversationId` route, `vite-plugin-pwa` generateSW→injectManifest custom `src/sw.ts` (suppress-if-viewing + per-conversation tag), client subscribe/permission + heal-on-mount, onboarding+settings+iOS-nudge UI, `dispatch-push-notifications` edge fn (shared-secret auth, corrected `notification_mode='all'` recipient SQL, blocked-user exclude, capped preview, `jsr:@negrel/webpush` + declarative `web_push:8030`), DB trigger + `pg_net` (CREATE EXTENSION + exception-wrapped) + `push_dispatch_config`; v1 pushes **personal DMs + group chats only** (`direct` kind) via a data-driven `push_type_policy` table (later phases flip a row to enable team/captain/announcement/match kinds; per-user `notification_mode` = the future user console); origin `2026-08-18-message-push-notifications-requirements.md` |
| `docs/plans/2026-09-08-001-feat-coin-flip-component-plan.md` | Implementation plan for the reusable coin flip component | 5 units: pure flip logic + injected random source, the component and its four-state machine (idle → calling → flipping → result), CSS coin animation, an external-control seam so a caller can supply the result, catalog/TOC. No schema, no persistence, no realtime. Break-first assignment and tie resolution are explicitly deferred to their owning Modules; origin `2026-09-08-coin-flip-component-requirements.md` |
| `docs/archive/plans/2026-04-17-001-feat-official-rulebook-reader-plan.md` | Implementation plan for the Official Rulebook Reader | 6 units, active branch `feature/official-rulebook-reader` |
| `docs/archive/plans/2026-04-27-001-feat-global-header-nav-rework-plan.md` | Implementation plan for the global header & navigation rework | 9 units in 3 phases, active branch `fix/header-mobile-rework` |
| `docs/archive/plans/2026-04-28-001-feat-modular-league-system-plan.md` | Implementation plan for the fully modular league system | 21 units across 8 phases (Phase 0 research + 7 implementation phases); supersedes April 18 plan; covers BCAPL SL handicap, audit log R21, threshold-charts wiring, team_format drop |
| `docs/archive/plans/2026-05-04-001-fix-lineup-to-scoring-transition-stability-plan.md` | Implementation plan for the lineup → scoring transition stability fix | 7 implementation units across 3 phases; new MatchPhaseGuard + MatchTransitionRecovery + useMatchPhase; hardened prep_match RPC; foreground polling backstop; deletes 6-month-old retry loop |
| `docs/archive/plans/2026-05-03-001-feat-unified-scoreboard-plan.md` | Implementation plan for the unified scoreboard refactor | 8 units across 3 phases; replaces 3 legacy scoreboards with 1 + tiebreaker fix; schema-derived display hints; TeamStatsCard generalized for points-mode; depends on PR #98 merge |
| `docs/plans/2026-06-04-001-feat-per-game-allocator-workshop-plan.md` | Implementation plan for the Per-Game Allocator Workshop | SUPERSEDED 2026-06-04 by `2026-06-04-002` (room plan, built against the building framing). Kept for history |
| `docs/plans/2026-06-04-002-feat-per-game-allocator-room-plan.md` | Implementation plan for the Per-Game Allocator ROOM — first room of the Scoring System Workshop building | 9 units: DB schema + 4 officials + tamper trigger; loader (never-throw); validator hardening (formula args shape check); runtime safety net around the allocator call (mirrors `fireTrigger`); snapshot extension + LIVE-path swap in `match-adapter.ts`; workshop room UI with save-time guard (validator + dry-run); league pick UI with apply-time preview; 17-Point smoke test through the LIVE scoring mutation; TOC. Built against `2026-06-04-scoring-system-workshop-building-requirements.md`. Branch `feat/per-game-allocator-workshop` |
| `docs/plans/2026-05-24-001-feat-live-scoring-resilience-plan.md` | Implementation plan for robust multi-device live scoring (resilience + concurrency) | 11 units / 5 phases; rely-on-client reconnect + catch-up refetch + polling fallback; guarded scoring RPCs (deny-flags-not-wipes, race-safe totals, N-device completion) on prep_match model; hold-and-send taps; sticky participation modes; branch `docs/live-scoring-resilience-brainstorm`; origin 2026-05-24 brainstorm |
| `docs/plans/2026-05-28-001-feat-operator-help-system-phase-1-plan.md` | Phase 1 implementation plan for the operator help system | 8 units: glossary data source (TS module registry, per-domain split) + GlossaryInfoButton wrapper + slug-aware wizard wrapper props + infoContent migration + coverage on league-v2/season-v2/operator-area screens + Learn hub at `/operator-learn` (Glossary section only) + `pnpm glossary:verify` drift audit + outside-LO walk acceptance gate; origin 2026-05-28 brainstorm |
| `docs/plans/2026-05-28-001-feat-passwordless-sign-in-plan.md` | Implementation plan for passwordless one-door sign-in (email OTP code + Google/Facebook; passwords kept-but-demoted) | 6 units; signInWithOtp `type:'email'` typed code, `shouldCreateUser` one-door, `?redirect` repair across all auth paths, Facebook can-lag on App Review, prod email-confirmations+SMTP gate; branch `docs/passwordless-auth-brainstorm`; origin 2026-05-28 brainstorm |
| `docs/ops/passwordless-auth-setup.md` | Production setup checklist for passwordless sign-in (OTP template, custom SMTP, email-confirmations, redirect allow-list, captcha, Facebook) | Companion to PRE_LAUNCH_CHECKLIST; local dev needs none of it |
| `docs/ops/mxroute-production-email.md` | Step-by-step runbook (written for Claude to walk Jack through) to make MXroute the production Supabase Auth mail server: mailbox, SPF/DKIM/DMARC, SMTP settings, code template, tests | Production only; staging stays on the built-in mailer |
| `docs/ops/mxroute-app-email.md` | Part 2 runbook for Jack: function secrets (staging + production) so our own Edge Functions (team invites) send through the same MXroute mailbox; locked `send-test-email` check with a what-the-error-means table | Invites stay off in the app until it passes |
| `docs/ops/push-notifications-secrets.md` | Secrets & key management for message push notifications — VAPID keypair + VAPID_SUBJECT + DISPATCH_SHARED_SECRET, where each lives per env, generation commands, rotation runbook | Unit 2 of the push-notifications plan; public key is build-time, private+secret are Supabase secrets / gitignored local env |
| `docs/archive/plans/2026-04-18-001-refactor-modular-handicap-scoring-systems-plan.md` | Implementation plan for the modular handicap/scoring foundation | Predecessor to the April 28 modular league system plan |
| `docs/archive/plans/2026-04-19-001-feat-league-house-rules-plan.md` | Implementation plan for org-level house rules | `house_rules` table + `ignore_org_house_rules` per-league flag |
| `docs/plans/2026-04-22-001-feat-placeholder-player-lifecycle-plan.md` | Implementation plan for the placeholder-player lifecycle | 23 migrations + RPCs + UI; merge / archive / undo-merge / org-scope |
| `docs/archive/plans/2026-04-24-001-fix-lineup-race-condition-plan.md` | Implementation plan for the lineup race-condition fix | Predecessor to the May 4 lineup→scoring transition stability plan |
| `docs/archive/plans/2026-04-29-001-feat-dark-mode-toggle-plan.md` | Implementation plan for the dark-mode toggle | Theme provider + ThemeToggle component |
| `docs/archive/plans/2026-04-29-001-fix-team-cascade-deletion-plan.md` | Implementation plan for the team-cascade-deletion fix | Migration `20260501000001` flips FKs from CASCADE to RESTRICT |
| `docs/archive/plans/2026-04-30-001-feat-navigation-ia-overhaul-plan.md` | Implementation plan for the navigation IA overhaul | Drove PR #124 (MemberLayout + AppSidebar + BottomTabBar + AppDrawer + OperatorOrgRow) |
| `docs/plans/2026-05-01-001-feat-modular-league-system-v2-plan.md` | Implementation plan for the modular league system v2 (League Wizard V2 + axis cleanup) | Builds on the April 28 modular league plan |
| `docs/archive/plans/2026-05-05-001-feat-scoring-modal-plumbing-plan.md` | Implementation plan for the scoring modal plumbing rework | Drove the scoring modal refactor |
| `docs/plans/2026-05-09-001-feat-messaging-overhaul-phase-1-plan.md` | Implementation plan for the messaging overhaul Phase 1 | Units 1–14: schema, triggers, auto-chats, past-member, profanity, failed-send, value-prop empty state, etc. |
| `docs/archive/plans/2026-05-17-001-feat-new-season-from-previous-plan.md` | Implementation plan for the next-season-from-previous wizard | Draft PR #120 |
| `docs/archive/plans/2026-05-17-002-feat-captain-reup-sheet-plan.md` | Implementation plan for the captain re-up sheet | Draft PR #121 |
| `docs/plans/2026-04-28-001-feat-modular-league-system-plan-supplements/` | Supplements directory for the modular league system plan | Append-only addenda used during execution |
| `docs/plans/2026-05-17-001-refactor-modular-framework-migration-plan.md` | Strangler-fig migration plan for the modular Scoring System refactor | Unit 1 (Win Calculator extraction) detailed; Units 2-9 sketched; each Unit extracts one Module piece-by-piece without breaking the shipping prepackaged Scoring Systems |
| `docs/plans/2026-05-29-002-feat-my-match-jump-in-plan.md` | Implementation plan for the "My Match" live-match jump-in shortcut | 5 units: team-scoped `getMyMatchMatches` query + `useMyMatchSurfaces` aggregate hook with lightweight realtime + BottomTabBar tab repurpose + AppDrawer "My Match" section (OperatorSection-mirrored) + AppSidebar parity; no DB schema changes; coordinates with future captain-doorbell on bottom-bar; branch `chore/safe-meantime-work` |
| `docs/archive/plans/2026-05-25-001-refactor-pairings-generator-extraction-plan.md` | Implementation plan for Pairings Generator (Module #8) v1 extraction | 8 units; lifts `gameOrder.ts` into `src/systems/pairings/` (three internal stages: pair-gen / ordering / break-rack); lineups in, player-id-tagged GameSlot[] out; deletes dead helpers; output shape variant-agnostic for future race-mode etc. Branch `feat/pairings-generator-extraction` |
| `docs/plans/2026-05-29-001-feat-onboarding-cascade-plan.md` | Implementation plan for the player/captain onboarding cold-start cascade (team join link → claim → captain approve) | 8 units / 3 phases; new `teams.join_token` + `team_join_requests` table; `/join/:token` page; `approve-join-request` edge fn (match-or-create via merge); triage board on MyTeams; doorbell; thin captain wizard; land-on-tonight's-match; builds on passwordless PR #159; origin 2026-05-28 brainstorm |
| `docs/plans/2026-06-02-001-feat-lineup-swap-recalibration-plan.md` | Implementation plan for mid-match lineup swap with full match recalibration | 5 units; finishes the Dec 2025 partial swap — system-agnostic `composeMatchThresholds` (deletes the `recalculateMatchThresholds` handicap-type leak), atomic `swap_player_in_lineup` RPC (cascade unplayed games + thresholds + audit), rewires `approveLineupChange` to call it + the missing `updateMatchRunningTotals`, popover-gate fix + waiting banner + resolution toast; branch `feat/lineup-swap-recalibration`; origin 2026-06-02 brainstorm |
| `docs/plans/2026-06-03-001-feat-lo-manual-match-scoring-plan.md` | Implementation plan for LO manual match scoring (v1 enter-from-blank) | 7 units; reuses prep_match/engine/scoreboard/modal + thin LO dual-slot write+finalize; dashboard card → week-accordion picker → two-phase page; based on many-eyes stack tip (PR #157); branch `feat/lo-manual-scoring` |
| `docs/plans/2026-06-04-001-feat-lo-match-review-correction-plan.md` | Implementation plan for LO match review & correction (v2 take-over/adjust) | 8 units; reuses v1 Entry/picker/ScoringDialog + many-eyes game_confirmations; confirmer-audit read, solo vacate + loCorrectGame override (appends operator row + reason), crash-safe reopen (keeps completion fields) → re-finalize/restore; eligibility = completed/awaiting; stacks on v1; branch `feat/lo-match-review-correction` |

### Future Work Folder

| Location | Purpose | Notes |
|----------|---------|-------|
| `/future/` | **Post-MVP features and optimizations** | Work to resume after MVP complete |
| `future/DATABASE-USAGE-MAP.md` | Phase 3 messaging TanStack migration inventory | Post-MVP optimization |
| `docs/archive/future/LEAGUE-SEASON-WIZARD-REFACTOR-TODO.md` | League/season wizard improvements | Future UX enhancements |
| `docs/archive/future/phase3-migration-approach.md` | Phase 3 TanStack Query migration planning | Post-MVP optimization |

### Archive Folder

| Location | Purpose | Notes |
|----------|---------|-------|
| `/archive/` | **Completed/obsolete planning files** | Reference only - not active work |
| `archive/PRIORITY-1-COMPLETE.md` | Auth & Members TanStack migration (complete) | ✅ Complete |
| `archive/PRIORITY-2-COMPLETE.md` | Team & Player data TanStack migration (complete) | ✅ Complete |
| `archive/TESTING-SETUP-PLAN.md` | Testing setup plan (tests now built) | ✅ Complete |
| `archive/USEREDUCER-MIGRATION-PLAN.md` | useReducer migration plan (complete) | ✅ Complete |
| `archive/OPTIMIZATION_SUMMARY.md` | Historical optimization record | Reference |
| `archive/MESSAGING_REFACTOR_PLAN.md` | Old messaging refactor plan (duplicate) | Obsolete |
| `archive/MESSAGING-REFACTOR-PLAN.md` | Old messaging refactor plan (duplicate) | Obsolete |
| `archive/EDIT-MODE-PLAN.md` | Edit mode plan (approach may have changed) | Reference |
| `archive/REFACTOR-LINEUP.md` | Lineup refactor architecture (future work) | Reference |
| `archive/REFACTOR-SCORING.md` | Scoring refactor architecture (future work) | Reference |
| `archive/TODO-CAPITALIZE-INPUT.md` | Capitalize input migration (mostly complete) | Reference |
| `archive/TODO-REPLACE-ALERTS.md` | Alert replacement TODO (mostly complete) | Reference |
| `archive/UI_IMPROVEMENTS_TODO.md` | UI improvements (mostly complete) | Reference |
| `archive/PRIORITY-3-ROADMAP.md` | Messaging TanStack Query migration (post-MVP optimization) | Future work |
| `archive/MIGRATION-TRACKER.md` | Hook migration tracker (complete) | ✅ Complete |
| `archive/NON-TANSTACK-DATABASE-CALLS.md` | Migration completion tracker (100% complete) | ✅ Complete |
| `archive/MUTATIONS-IMPLEMENTATION.md` | Mutations infrastructure summary (Phase 1 complete) | ✅ Complete |
| `archive/CENTRAL-DATABASE.md` | Early migration notes/questions | Reference |
| `archive/FEATURES_TO_SALVAGE.md` | Feature salvage notes | Reference |
| `archive/realtime-strategy.md` | Real-time strategy (implemented) | ✅ Complete |
| `archive/PLAYER_HANDICAP_IMPLEMENTATION.md` | Player handicap implementation plan (done) | ✅ Complete |
| `archive/tanstack-migration-todo.md` | TanStack migration tracking | ✅ Complete |
| `archive/messaging-system-audit.md` | Messaging TanStack audit (100% complete) | ✅ Complete |
| `archive/TESTING-ISSUES.md` | Testing issues from migration | Reference |

### Build & Package Files

| File | Purpose |
|------|---------|
| `package.json` | Project dependencies and npm scripts |
| `package-lock.json` | npm dependency lock file |
| `pnpm-lock.yaml` | **pnpm dependency lock** (primary) |
| `pnpm-workspace.yaml` | pnpm workspace configuration |
| `index.html` | Vite HTML entry point |

### Operator Scripts (`/scripts/`)

Node-only tooling the operator runs manually (not part of the app bundle).

| File | Purpose |
|------|---------|
| `scripts/clean-rulebook.ts` | Orchestrator — turns the CSI rulebook PDF into committed TS data modules under `src/officalBCARulebook/cleaned/`. Usage: `pnpm tsx scripts/clean-rulebook.ts --pdf "<abs-path>"` |
| `scripts/clean-rulebook/extractPdfText.ts` | `pdfjs-dist` wrapper: PDF → per-page text |
| `scripts/clean-rulebook/scrubText.ts` | Strip running headers, normalize whitespace (preserves double-space markers) |
| `scripts/clean-rulebook/splitSections.ts` | Slice scrubbed text at "RULES SECTION N" markers |
| `scripts/clean-rulebook/splitRules.ts` | Slice a section into `Rule[]` using double-space delimiters; filters figure noise |
| `scripts/clean-rulebook/writeModules.ts` | Emit the `index.ts` + per-game `.ts` modules |
| `scripts/clean-rulebook/verifyRulebook.ts` | Pre-commit sanity checks on the cleaned data |
| `scripts/clean-rulebook/games.ts` | Canonical list of games (slug, display name, section number) |
| `scripts/clone-prod-to-local.mjs` | **Clone prod public data → local DB over the API** (`pnpm clone-prod`, needs `PROD_SERVICE_ROLE_KEY`). Reads prod via the `service_role` key (no DB password — Supabase's is write-only) and writes ONLY to local Postgres (`127.0.0.1:54322`, hardcoded). Introspects local schema (skips generated cols), truncates each public table, then copies rows with FK checks + triggers off (`session_replication_role=replica`). Public-only (no `public→auth` FKs); local logins keep working. Read-only on prod; no prod changes. |
| `scripts/dev-fresh-seasons.mjs` | `pnpm run dev:fresh-seasons`: LOCAL-only. Rebuilds the three seed leagues of Tester Org so their seasons start this week on each league's night. Reuses STEP 5 – STEPS 6 + 7 of `database/dev_starting_point.sql`; keeps logins, players, org, venue and any other league; one transaction |
| `scripts/e2e-setup.mjs` | E2E foundation seed runner. Wired to `pnpm e2e:setup`. Validates `E2E_LOCAL_OK=true`, then pipes `database/e2e_seed.sql` into local Supabase via the `pg` client. |
| `scripts/e2e-verify-auth.mjs` | E2E bcrypt-hash verification gate. Wired to `pnpm e2e:verify-auth`. Confirms the committed hash matches `E2E_PW` via Postgres `crypt()`. |
| `scripts/e2e-verify-factories.ts` | E2E factory smoke-check. Wired to `pnpm e2e:verify-factories`. Calls each factory and asserts the resulting DB rows. |
| `scripts/check-whats-new.mjs` | **CI guard: a PR must add a What's New note (a file in `src/whatsNew/notes/`), declare `[no-changelog]`, or be a release (version change in `package.json`, so Jack's release PR never goes red).** | 2026-11-01 |
| `scripts/check-query-tests.mjs` | **CI guard: a PR that changes a database query must have a real-database test that uses it** (My Stats #277 shipped a query Postgres rejected while every unit test passed). Query code = a changed line inside a Supabase call chain or a select constant one uses; covered = a file under `src/__tests__/database/` imports the module AND uses it. Waiver `[no-db-test: <reason>]` in the PR description, printed in the job summary (no approval step). Fails on the #277 bug commit; run by `.github/workflows/query-tests.yml` | Helpers in `scripts/query-tests/`; tests `src/__tests__/unit/checkQueryTests.test.ts` |
| `scripts/query-tests/` | Pure helpers for the query guard: `diff.mjs` (`git diff -U0` → changed lines per file), `spans.mjs` (which lines are inside a query region), `coverage.mjs` (does a db test import AND use a module), `detect.mjs` (which files are app source), `evaluate.mjs` (the verdict + waiver parsing) | Plain JS so CI runs them with bare node |
| `scripts/check-email-dns.mjs` | `pnpm run check:email-dns [domain] [selector]`: looks up SPF / DKIM / DMARC / MX via public DNS and prints PASS/FAIL each; exits 1 on any fail. Catches a DKIM key split into separate records (live on rackemleagues.com 2026-11-19) | Rules in `scripts/email-dns/evaluate.mjs`; tests `src/__tests__/unit/checkEmailDns.test.ts`; used by `docs/ops/mxroute-production-email.md` |
| `scripts/email-dns/evaluate.mjs` | Pure rules for the email DNS check (one SPF that allows MXroute, ONE full-length DKIM record, one DMARC, MX on mxrouting.net) | Network-free so it is unit-tested |
| `scripts/fetch-season-fixture.mjs` | **Build the season-replay answer key** — READ-ONLY prod fetch (SELECTs, paged past the 1000-row cap) of the one completed season → `src/__tests__/fixtures/season-2026-sunday-9ball.json`. Needs `PROD_SERVICE_ROLE_KEY` in `.env.local` |
| `scripts/season-fixture/buildFixture.mjs` | Pure allow-list anonymiser for the fixture: teams → "Team A…", weeks → numbers, no player ids/names/dates, confirmations → yes/no; bye matches dropped |
| `scripts/test-summary.mjs` | **CI test results in plain language** — reads the vitest JSON report and writes the job summary: counts, failures first, skipped/todo named, and tests on main that are gone from the branch (from main's last uploaded report). Exits 2 on a missing report rather than claiming "0 passed". Run by both test jobs in `checks.yml` with `if: always()` | Pure part `scripts/test-summary/summarize.mjs`; tests `src/__tests__/unit/testSummary.test.ts` |
| `scripts/mutation-summary.mjs` | Plain-language mutation report: "Of N deliberate mistakes, tests caught X", each miss as file:line + the change in words, accepted ones with their reason, tests that ran on mistakes but caught none | Pure part `scripts/mutation-summary/summarize.mjs`; tests `src/__tests__/unit/mutationSummary.test.ts` |
| `scripts/stamp-whats-new.mjs` | **Runs automatically inside `npm version`** (the `version` script in package.json): folds every `src/whatsNew/notes/*.json` into a dated block under the STAMP marker in `releases.ts`, builds the summary from headlines, deletes the note files, all in the commit that gets tagged. Quiet success when there are no notes or the version is already stamped. | 2026-11-01 |
| `scripts/check-migration-versions.sh` | **CI guard: fails if two files in `supabase/migrations/` share a version number.** `schema_migrations` is keyed on version alone, so a collision merges cleanly in git (filenames differ) but can never both apply — it surfaces only at deploy, aborting it before the S3 upload. Run by `.github/workflows/checks.yml` on every PR and as a pre-flight step in both deploy workflows. Takes an optional dir arg (default `supabase/migrations`). |

### GitHub Workflows (`/.github/workflows/`)

| File | Purpose |
|------|---------|
| `.github/workflows/checks.yml` | **Pre-merge checks (`pull_request` + push to `main`).** The repo's first PR-triggered workflow — before it, the only automation was the deploy workflows, so a whole class of mistake could only be found by breaking a deployed environment. Three parallel jobs: the duplicate-migration-version guard, the vitest `unit` project (NOT `db`, which needs a local Postgres), and `pnpm run lint --max-warnings 0` + `pnpm run build` (`tsc -b` + vite build) as the authoritative typecheck. Lint is zero-warning because `react-hooks/exhaustive-deps` (stale-value hooks) is only a warning. |
| `.github/workflows/query-tests.yml` | Runs `scripts/check-query-tests.mjs` on every PR, including when the description is edited (so adding a `[no-db-test: …]` waiver re-runs it). Diff and PR body go via files (no script injection) |
| `.github/pull_request_template.md` | PR description skeleton: what changes, then **Test results** in a fixed order — failures first, counts from the Checks run, one line per new/changed test (what it protects + exact value), collapsed Break records. Lists the CI markers (`[no-changelog]`, `[no-db-test: …]`) | |
| `.github/workflows/deploy-staging.yml` | Build + migrate + deploy to staging on push to `main`. Sets `VITE_PUSH_NOTIFICATIONS=true` (push is un-gated on staging) and `VITE_PASSWORDLESS_SIGN_IN=true` (matches production; staging keeps the built-in mailer). |
| `.github/workflows/deploy-production.yml` | Build + migrate + deploy edge functions + deploy to production, on release. |

### Orphaned/Unknown Files

*Previously listed `cUsersshodbpersonalsupabase-learning-hubsrcutilsscheduleGenerator.ts` (corrupt path) — confirmed not present on disk; entry removed.*

---

## ⚙️ Configuration Files

### TypeScript Configuration

| File | Purpose |
|------|---------|
| `tsconfig.json` | Main TypeScript configuration |
| `tsconfig.app.json` | App-specific TypeScript config |
| `tsconfig.node.json` | Node/build TypeScript config |

### Build & Development Tools

| File | Purpose |
|------|---------|
| `vite.config.ts` | Vite build tool configuration |
| `vitest.config.ts` | Vitest test runner configuration |
| `vitest.stryker.config.ts` | Unit-only vitest config for mutation testing (Stryker can't select a project): scoring/utils tests + `src/__tests__/unit`, never the DB | |
| `stryker.config.mjs` | **Mutation testing** (`pnpm test:mutation`, local only): makes deliberate mistakes in the scoring/handicap code and checks the tests catch them. Concurrency 2, incremental; report in `reports/mutation/` | Read it with `node scripts/mutation-summary.mjs` |
| `eslint.config.js` | ESLint code quality configuration |
| `components.json` | shadcn/ui components configuration |

### Editor Configuration

| Directory/File | Purpose |
|----------------|---------|
| `.vscode/settings.json` | VSCode workspace settings |
| `.vscode/extensions.json` | Recommended VSCode extensions |
| `.claude/settings.local.json` | Claude Code local settings |

### Environment & Git

| File | Purpose |
|------|---------|
| `.env` | Environment variables (**NOT in git**) |
| `.gitignore` | Git ignore patterns |

---

## 🧠 Memory Bank (Project Intelligence)

> **Location**: `/memory-bank/`
> **Purpose**: Living documentation that Claude Code uses to understand project context, patterns, and decisions

### Core Memory Bank Files

| File | Purpose | Last Updated |
|------|---------|--------------|
| `projectbrief.md` | Foundation document - project goals and scope | Sep 22 |
| `productContext.md` | Why this exists, problems it solves, UX goals | Oct 15 |
| `activeContext.md` | Current work focus, recent changes, next steps | Oct 26 ✨ |
| `progress.md` | What works, what's left, current status | Oct 15 |
| `architecture.md` | System architecture and key decisions | Oct 15 |
| `currentStatus.md` | Current project status | Oct 15 |

### Feature-Specific Memory Files

| File | Purpose | Last Updated |
|------|---------|--------------|
| `databaseSchema.md` | Database schema documentation | Oct 26 |
| `messagingSystemProgress.md` | Messaging feature progress tracker | Oct 26 |
| `scheduleReviewSystem.md` | Schedule review feature docs | Oct 15 |
| `tournamentSchedulingPattern.md` | Tournament scheduling logic | Oct 15 |
| `leagueCreationWizard.md` | League wizard implementation | Oct 15 |
| `profanity-filter-implementation.md` | Profanity filter docs | Oct 26 |
| `perpetualBCADates.md` | BCA date handling patterns | Oct 26 |
| `edsPlan.md` | Ed's planning notes | Oct 26 |
| `futureFeatures.md` | Future feature ideas | Oct 15 |
| `API-HOOKS-USAGE.md` | TanStack Query API hooks usage guide | Nov 7 ✨ |
| `CENTRAL-DATABASE-IMPLEMENTATION.md` | TanStack Query patterns and migration approach | Nov 7 ✨ |
| `authorize-new-players.md` | Notes on the authorize-new-players org-level toggle |
| `BRANCH-placeholder-players.md` | Branch-tracking notes for the placeholder-player work |
| `PLAN-5v5-substitute-flow.md` | Substitute-flow plan for 5v5 lineups |
| `PLAN-branch1-modularization.md` | Branch 1 plan for the modular handicap/scoring system |
| `PLAN-branch2-fargo-points.md` | Branch 2 plan for Fargo per-game point accumulation |
| `PLAN-email-invites.md` | Email-invite plumbing plan |
| `PLAN-fargo-handicap-system.md` | Full Fargo handicap-system plan (rating + scoring + thresholds) |
| `PLAN-lo-manual-scoring.md` | Plan for LO-driven manual scoring entry |
| `PLAN-placeholder-players.md` | Original placeholder-player plan (predecessor to the lifecycle PR series) |
| `PLAN-pp-removal.md` | Plan for safely removing placeholder players |
| `PLAN-stats-and-standings.md` | Stats-and-standings architecture plan |
| `PLAN-wizard-v2-cleanup.md` | Cleanup tasks for Wizard V2 follow-up |
| `preferences-system-status.md` | Status doc for the modular preferences system |
| `pwa-implementation-guide.md` | PWA setup guide (offline + install) |
| `progress.md` | High-level progress tracker (core Memory Bank file) |
| `systemPatterns.md` | System architecture patterns (core Memory Bank file) |

### Active Planning Documents (`/memory-bank/plans/`)

| File | Purpose | Status |
|------|---------|--------|
| `plans/PLAN-standings-points-fix.md` | Phased plan for the all-teams-negative standings bug: par points rule (Ed's scoresheet), re-score the season, tiebreaker audit + rebuild as its own piece, lint cleanup | Active (Phase 1 done) |
| `plans/PLAN-wizard2.md` | Wizard 2.0 framework — clean rebuild of league wizard with reusable shell, schemas, and step contract | Planning (current branch: `wizard-2-creation`) ✨ |
| `plans/playoff-system-plan.md` | Playoff system architecture and implementation plan | Existing |
| `plans/bye-team-enhancement-plan.md` | Plan for treating byes as real team rows | Implemented (migrations `20260501000002`–`04`) |
| `plans/NOTE-scoring-abbreviations.md` | Reference note for scoring-screen abbreviations | Reference |
| `plans/schedule-manual-manipulation-plan.md` | Plan for manual schedule manipulation features | Planning |
| `plans/TODO-championship-date-reminders.md` | TODO list for championship-date reminder UX | Backlog |
| `plans/TODO-season-preferences-editor.md` | TODO list for the season-level preferences editor | Backlog |

### Memory-bank Archive (`/memory-bank/archive/`)
- `architectural-reframe-2026-05-01.md` - May 2026 architectural reframe notes.
- `BRANCH-venue-table-sizes.md` - Branch-tracking notes for the venue table-sizes feature.
- `lo-manual-scoring-investigation.md` - Investigation notes for LO manual scoring (precursor to the plan).
- `phase-0c-full-e2e-research-notes.md` - Research notes from the E2E Phase 0c pass.

---

## 🗄️ Database Schema & Migrations

> **Location**: `/database/`
> **Purpose**: SQL migration files for local Supabase instance

### Core Database Tables

| File | Purpose |
|------|---------|
| `members.sql` | Member profiles and authentication |
| `leagues.sql` | League definitions |
| `seasons.sql` | Season configuration |
| `teams.sql` | Team data |
| `team_players.sql` | Team roster relationships |
| `venues.sql` | Venue information |
| `venue_owners.sql` | Venue ownership relationships |
| `league_venues.sql` | League-venue associations |
| `matches.sql` | Match data (original) |
| `matches_unfinished.sql` | Match schema iteration |
| `matches_complete.sql` | Final match schema |
| `season_weeks.sql` | Season week structure |

### League Operator System

| File | Purpose |
|------|---------|
| `league_operators.sql` | League operator definitions (original) |
| `league_operators_unfinished.sql` | Operator schema iteration |
| `league_operators_complete.sql` | Final operator schema |
| `league_operators_update1.sql` | Operator schema update |
| `operator_blackout_preferences.sql` | Operator scheduling blackout dates |

### Messaging System (`/database/messaging/`)

| File | Purpose |
|------|---------|
| `README.md` | Messaging system setup guide |
| `SETUP_messaging_system.sql` | Complete messaging system setup |
| `MIGRATION_messaging_fixes.sql` | Messaging migration fixes |
| `conversations.sql` | Conversation table |
| `conversation_participants.sql` | Participant relationships |
| `messages.sql` | Message data |
| `blocked_users.sql` | Blocked user relationships |
| `messaging_rls_policies.sql` | Row-level security policies |
| `enable_realtime.sql` | Realtime subscription setup |
| `create_conversation_function.sql` | Create conversation function |
| `create_dm_conversation_function.sql` | DM conversation function |
| `create_group_conversation_function.sql` | Group conversation function |
| `create_announcement_conversation_function.sql` | Announcement function |
| `create_organization_announcement_function.sql` | Org announcement function |
| `fix_all_messaging_policies.sql` | Policy fixes |
| `fix_blocked_users_rls.sql` | Blocked users RLS fix |
| `fix_dm_conversation_function.sql` | DM function fix |
| `add_profanity_filter_columns.sql` | Profanity filter support |
| `clear_test_messages.sql` | Test data cleanup |
| `debug_current_conversations.sql` | Debugging query |
| `debug_messages_policy.sql` | Policy debugging |

### 3x3 Scoring System (`/database/scoring3x3/`)

| File | Purpose |
|------|---------|
| `match_lineups.sql` | Match lineup data |
| `lineups.sql` | Lineup definitions |
| `match_games.sql` | Individual game results |
| `handicap_chart_3vs3.sql` | 3v3 handicap chart |
| `create_substitute_members.sql` | Substitute member support |
| `enable_realtime_match_games.sql` | Realtime game updates |
| `add_5v5_lineup_support.sql` | Schema additions to support 5v5 in the same scoring tables |
| `add_unique_constraint_match_lineups.sql` | UNIQUE constraint on `match_lineups` to prevent duplicate rows |
| `change_game_confirmations_to_member_ids.sql` | Switches game-confirmation tracking from emails to member IDs |
| `database_changes_summary_2025_01_11.sql` | Historical change-summary doc (kept for reference) |
| `enable_matches_realtime.sql` | Adds `matches` to the realtime publication |
| `match_verification_columns.sql` | Match-row verification columns (per-team verify state) |

### 5x5 Scoring System (`/database/scoring5x5/`)
- `handicap_chart_5v5.sql` - 5v5 handicap chart seed.
- `handicap_chart_5v5_simple.sql` - Simplified 5v5 chart variant.

### Reporting System (`/database/reporting/`)
- `MIGRATION_upgrade_reporting_system.sql` - Migration to upgrade the user-report tracking system.

### Database Schemas (`/database/schemas/`)
- `playoff_configurations.sql` - Schema definition for the `playoff_configurations` table.

### Database Policies (`/database/policies/`)
- `matches_player_verification.sql` - Player-verification RLS policy for the matches table.

### Database Tests (`/database/tests/`)
- `test_messaging_rls.sql` - Manual RLS tests for messaging tables.
- `test_reporting_rls.sql` - Manual RLS tests for the reporting tables.

### Database Dev Dumps + Seeds (`/database/dumps/`, `/database/staging_seeds/`, `/database/test_data/`)
*Dev-only — never run against production.*

- `database/dumps/` - 20 dated SQL dumps used for snapshot capture and rollback during heavy migrations. Stored for reference; not auto-applied.
- `database/staging_seeds/seed_staging_users.sql` - Staging-environment seed users for QA flows.
- `database/test_data/` - 7 SQL files holding bespoke test datasets (specific bug-reproduction fixtures, ad-hoc team/match shapes for manual testing).
- `database/dev_starting_point.messaging-system-overhaul.sql` - Branch-scoped dev seed used during the messaging overhaul work.
- `database/fix_dump.py`, `database/fix_match_games.py`, `database/fix_match_lineups.py` - Python helpers for cleaning up SQL dump quirks before replay.
- `database/dump.sql` - Latest convenience dump (rotated manually).

### Migrations & Utilities

| File | Purpose |
|------|---------|
| `migrations/add_handicap_variant_to_leagues.sql` | Migration: Add handicap_variant fields to leagues table |
| `migrations/add_match_results_tracking.sql` | Migration: Add match results tracking system |
| `migrations/` (additional ~30 historical files) | **Pre-supabase/migrations/ historical migrations.** Bulk of early-development schema changes lives here as named SQL files (not timestamp-prefixed). Examples: `add_position_tracking_to_match_games.sql`, `add_preferences_table.sql`, `add_vacate_requested_by.sql`, `allow_players_update_match_thresholds.sql`, `authorize_new_players_feature.sql`, `complete_rls_reset.sql`, `create_organization_staff_table.sql`, `create_organizations_table.sql`, `disable_all_rls_for_development.sql`, `disable_rls_for_development.sql`, `drop_all_league_operators_rls_policies.sql`, `drop_league_operators_table.sql`, `drop_league_operators_table_v2.sql`, `fix_handicap_chart_games_to_lose.sql`, `fix_lineup_unlock_policy.sql`, `fix_match_lineups_unlock_policy.sql`, `increase_handicap_precision.sql`, `migrate_league_operator_data.sql`, `migrate_venues_to_organizations.sql`, `nuclear_drop_all_rls_policies.sql`, `populate_handicap_chart_tie_lose.sql`, `remove_match_lineups_check_constraint.sql`, `rename_league_email_phone_to_organization.sql`, `rename_operator_id_to_organization_id.sql`, `restore_match_games.sql`, `restore_match_lineups.sql`, `update_get_operator_stats_function.sql`, `update_handicap_columns_for_5v5_percentages.sql`, `update_operator_blackout_preferences_rls.sql`, `update_season_weeks_rls.sql`. *Going forward, all new migrations should land under `supabase/migrations/` with a timestamp prefix.* |
| `scoring3x3/add_game_type_to_match_games.sql` | **Add game_type column to match_games (denormalized for performance)** |
| `tests/` | Database test files |
| `e2e_seed.sql` | **E2E test foundation seed** — local-only sandbox (1 test org, 1 venue, 5 foundation users with auth.identities + non-NULL token columns for GoTrue compatibility). Idempotent. Double-guarded against running anywhere but local Supabase. |
| `dev_starting_point.sql` | **THE dev seed.** Single-paste setup for local dev: 4 logins (dev@test.com + 3 captains, all password "password"), Tester Org with mock Stripe, Sams's Billiards venue, 3 leagues (3v3 Tuesday, Standard 5v5 Wednesday, Fargo 5v5 Thursday — start dates today/today+1/today+2), 12 teams with full rosters (captain + 4 placeholders), ~102 matches, 130 placeholder members. Idempotent. Documented in the root README's "Local development setup" section. |
| `README_DATABASE_INTEGRATION.md` | Database integration guide |
| `MESSAGING_AND_REPORTING_COMPLETE.md` | Messaging/reporting completion notes |

### Database Utilities & Fixes

| File | Purpose |
|------|---------|
| `rebuild_all_tables.sql` | Complete database rebuild script |
| `seed_fake_members.sql` | Fake member data for testing |
| `seed_fake_members.sql.backup` | Backup of seed data |
| `add_member_insert_policy.sql` | Member insert RLS policy |
| `fix_members_rls.sql` | Member RLS fixes |
| `check_members_policies.sql` | Member policy check |
| `check_authenticated_members.sql` | Auth member check |
| `test_auth_context.sql` | Auth context testing |
| `championship_date_options.sql` | Championship date calculations |
| `delete_season.sql` | Season deletion function |
| `migrate_matches_to_season_week_id.sql` | Match migration |
| `migration_matches_add_round_number.sql` | Round number migration |
| `matches_unfinished_update1.sql` | Match schema update |

### Database Maintenance Scripts (`/database/maintenance/`)

Developer-only, hand-run scripts for rare data-surgery tasks. Not deployed, not in the app UI — run manually from the Supabase SQL editor by someone with service access.

| File | Purpose |
|------|---------|
| `database/maintenance/README.md` | What lives here and the rules for adding scripts |
| `database/maintenance/mergeRegisteredPlayers.sql` | Merge two REAL registered accounts belonging to the same person (dup-signup). Reuses `merge_placeholder_into_member_v2`; preview + one-transaction merge + dead-login cleanup steps |
| `database/maintenance/diagnose_standings_points.sql` | READ-ONLY. Per completed match in a season, compares stored `*_points_earned` against the points rule applied to the match's saved targets + confirmed games, flags mismatches, and totals stored vs expected per team. Built to chase the all-teams-negative standings bug |
| `database/maintenance/recalculate_points_3man_1_preview.sql` | Step 1 of 3, READ-ONLY. Previews re-scoring stored `*_points_earned` on completed Points 3-Man (`linear_above_threshold`, games-mode) matches against their SAVED targets, correcting matches mis-scored before the saved-targets engine fix. Flags matches whose stored games disagree with `match_games` as `needs_review` |
| `database/maintenance/recalculate_points_3man_2_apply.sql` | Step 2 of 3. One transaction: backup to `maintenance.points_recalc_backup`, then update only `*_points_earned` |
| `database/maintenance/recalculate_points_3man_3_undo.sql` | Step 3 of 3, only if needed. Restores the latest apply run from the backup |

---

## 🎭 End-to-End Testing (`/tests/e2e/`)

Playwright-based browser tests. Local-only for v1. Two purposes:
regression coverage + raw demo video for sales reels (via slow-motion
+ headed run mode). The scaffolding is designed so future plans can
include "do test stuff" as a unit and have it materially mean
"compose factories + drive UI in 10–30 lines per spec."

See `tests/e2e/README.md` for the runbook (one-time setup, run modes,
how to add a new test, demo recording, cleanup model).

### Configuration & Setup

| File | Purpose |
|------|---------|
| `playwright.config.ts` | Playwright config. Drives `E2E_DEMO=1` slow-motion mode, the `setup` → `chromium` project chain, the non-localhost startup guard. |
| `tests/e2e/README.md` | Runbook for the E2E scaffolding. |
| `tests/e2e/auth.setup.ts` | Multi-user auth setup. Iterates the foundation palette, drives UI login per user, saves per-user storage states under `tests/e2e/.auth/`. |

### Fixtures (Shared Test Primitives)

| File | Purpose |
|------|---------|
| `tests/e2e/fixtures/users.ts` | Foundation user palette. Exports `E2E_USERS`, `E2E_ORG_ID`, `E2E_VENUE_ID`, `getStorageState(key)`, `getMemberId(key)`. The starting point every spec imports from. |
| `tests/e2e/fixtures/serviceClient.ts` | Local-only Supabase service-role client (bypasses RLS for setup operations). Hardcoded demo JWT, never replaced with a real key. |
| `tests/e2e/fixtures/factories.ts` | Test data factories: `createLeague`, `createSeason`, `createTeam`, `createMatch`, `createMatchReadyForLineup`. The bit that makes future tests cheap. |

### Specs

| File | Purpose |
|------|---------|
| `tests/e2e/dashboard.spec.ts` | Smoke: dashboard renders for a foundation user (captain-1). |
| `tests/e2e/specs/lineup-flow.spec.ts` | Reference example: single-captain pattern (captain reaches a match's lineup page). Copy this shape for future captain-side feature tests. |
| `tests/e2e/specs/wizard-tour.spec.ts` | Reference example: LO multi-stage tour. Doubles as the demo-recording target (`pnpm test:e2e:demo --grep wizard-tour`). |

## 💻 Source Code (`/src`)

> **Total**: 270 TypeScript/TSX files
> **Package Manager**: **pnpm** (not npm)

### 📁 Root Level (`/src`)

| File | Purpose |
|------|---------|
| `App.tsx` | Main application component with routing |
| `main.tsx` | Application entry point |
| `supabaseClient.ts` | Supabase client configuration |
| `supabaseClient.test.ts` | Tests for the realtime survival heartbeat handler (worker + reconnect-on-dead-socket) |
| `vite-env.d.ts` | Vite TypeScript definitions |
| `config/environment.ts` | App environment detection (dev/staging/prod) + banner config |
| `config/featureFlags.test.ts` | Proves `EMAIL_INVITES_ENABLED` is on in staging only (off in production and local dev), and still forceable with `VITE_EMAIL_INVITES` | Gated email invites |
| `components/EnvironmentBanner.tsx` | Top-of-app banner labeling non-production builds |
| `themes/palettes.ts` | **Custom colour schemes (GATED, non-production)** — the fourth theme choice beside Light/Dark/System: each scheme = one complete look built on one mode (`COLOUR_SCHEMES`); `applyScheme` sets `data-palette` on `<html>`, `ThemeToggle` switches the mode. Applied at boot from `main.tsx` |
| `themes/palettes.css` | Imports the custom-scheme files into `index.css` |
| `themes/high-contrast.css` | High Contrast scheme (light-based) — black and white: black home / white away panels |
| `themes/blue-gold.css` | Blue & Gold scheme (dark-based) — navy page, gold buttons, navy home / gold away |
| `themes/felt.css` | Felt scheme (dark-based) — felt-green page, green buttons, green home / cue-ball away |
| `themes/pastel.css` | Pastel scheme (light-based) — blush page, lavender buttons, periwinkle home / peach away |
| `themes/strawberry-cream.css` | Strawberry & Cream scheme (light-based) — cream page, soft strawberry buttons, strawberry home / cream away |
| `components/CustomSchemePicker.tsx` | Custom colour-scheme dropdown shown by `ThemeToggle` while "Custom" is selected (non-production) |
| `themes/palettes.test.ts` | Guard: every scheme CSS rule is scoped to its own `data-palette` (so a scheme can never change Light / Dark / other schemes) + every listed scheme has its imported file |
| `themes/noFixedColours.test.ts` | Guard: app code uses theme tokens, never fixed Tailwind colours (`bg-blue-50`, `text-red-600`…), so every custom scheme reaches every screen. Allow-list: ball icons, Google logo, printed QR, env banner, dev pages, `bg-black/NN` overlays |
| `components/ThemeToggle.test.tsx` | Light / Dark / System after a custom scheme clear it completely; Custom opens on the first scheme |

---

### 🧪 Tests (`/__tests__`)

#### Integration Tests (`/__tests__/integration/`)
- `SeasonCreationWizard.critical.test.tsx` - Critical path tests
- `SeasonCreationWizard.smoke.test.tsx` - Smoke tests
- `RulesPage.test.tsx` - `/rules` landing: filter chips, search, zero-results, clear actions
- `RuleDetailPage.test.tsx` - `/rules/:game/:ruleId`: happy path, drawer, unknown-ID fallback
- `RulesPageHouseRules.test.tsx` - House rules chip, scope picker, merged search, TOC interleave, differences-only, discovery nudge
- `HouseRuleDetailPage.test.tsx` - `/rules/house/:scope/:scopeId/:ruleId`: happy path, drawer, CSI backlink, standalone variant, unknown-ID fallback
- `LeagueRulesPage.test.tsx` - Org-wide house rules manager: render, Add/Cancel form, delete-with-Undo

#### Unit Tests (`/__tests__/unit/`)
- `messageQueries.test.ts` - Message query utilities
- `profanityFilter.test.ts` - Profanity filter
- `scheduleUtils.test.ts` - Schedule utilities
- `cleanup.smoke.test.ts` - Rulebook cleanup output smoke checks (18 tests)
- `resolveRuleId.test.ts` - Deep-link rule resolver
- `listForEd.test.ts` + `listForEd.helpers.ts` - Keeps `LIST_FOR_ED.md` and the `docs/list/` item files matched (every line links a real file; every item has exactly one line)
- `testHygiene.test.ts` + `testHygiene.helpers.ts` - **CI guard against silent skips**: a skip/todo without `// skip-reason:`, any `.only`, a test file no vitest project runs (globs read from `vitest.config.ts`), or a test body that returns part-way through. Parses with the TypeScript compiler, so "skip" in strings/comments is ignored
- `testSummary.test.ts` - The CI results summary: real counts, failures first with the error's first line, skipped vs todo, a load failure counted as a failure, removed tests named
- `mutationSummary.test.ts` - The mutation report: "caught all", misses with file:line + change in words, untested lines flagged, accepted shown apart (never as caught), idle tests named
- `checkEmailDns.test.ts` - The email DNS checker: a DKIM key split into 4 records fails (the live bug), a cut-off key fails, two SPF records fail, SPF without MXroute fails, MX host is named
- `mailConfig.test.ts` - App-email settings: MXroute defaults (465 + TLS, sender = login), plain on the local test port, missing host/user/password skips email, team names with HTML are escaped
- `edgeFunctionCors.test.ts` - send-invite allows the four headers supabase-js sends, from the shared list (the 2026-12-22 staging Email-button block).
- `errorCodes.test.ts` - Error codes: each used code is listed, used once, and every listed code is in use; no toast imported straight from sonner
- `inviteLink.test.ts` - The invite email link: only our own sites (it carries a one-time sign-in key), opens /claim-player with the invite and key.
- `inviteEmail.test.ts` - The invite email wording: organization invite (new / existing account), team invite unchanged, names escaped.
- `checkQueryTests.test.ts` - The query-test guard: the #277 shape (embed edited inside a select constant, no db test) fails; import-only coverage fails; empty waiver fails; `Array.from` isn't a query; diff parsing
- `buildSeasonFixture.test.ts` - The fixture anonymiser: no uuid / date / unlisted column leaks; byes skipped; weeks ordered by date; stable fake team names; snapshot ids + timestamp dropped
- `seasonReplay.test.ts` - **Season replay**: all 64 real matches of the 2026 Sunday 9-ball season re-scored through today's code must reproduce the stored games won + points, engine must agree with legacy, and stored lineups must give the stored targets (6 named exceptions, each must still differ). Fixture + exceptions are hash-pinned
- `seasonReplay.helpers.ts` - Fixture match → the app's own scoring inputs (`readScoringSnapshot`, `buildThresholdInputs`, `computeEngineTotalsFromLineups`, `computeMatchRunningTotals`); no scoring re-implemented
- `../fixtures/season-2026-sunday-9ball.json` - Anonymised real season (64 matches, 1,170 games) — the scoring answer key. Regenerate with `node scripts/fetch-season-fixture.mjs`
- `useRulebookSearch.test.ts` - In-memory substring search hook
- `searchSnippet.test.ts` - Snippet extraction + highlight helpers
- `copyLinkButton.test.tsx` - Share-link clipboard button
- `searchHouseRules.test.ts` - Pure substring search over house-rule title + body
- `groupHouseRules.test.ts` - TOC interleave grouping: standalones, override pairing, specificity ordering
- `houseRuleForm.test.tsx` - HouseRuleForm: validation, effect-type switch, CSI suggestions, snippet picker, dirty state

#### Test Documentation
- `__tests__/README.md` - **Test directory conventions.** Explains the vitest `unit` vs `db` project split, where to put new tests, the one rule that matters (`db`-touching tests go under `__tests__/database/`), and how to run them. Read this before adding a new test file.

#### Database Tests (`/__tests__/database/`)
- `autoForfeitSweep.db.test.ts` - **Auto-forfeit sweep.** Builds one league with five past/future matches and calls `sweep_auto_forfeits()` once, asserting every branch: past-due + one-captainless → forfeit to the captained team; both-captained → ignored; neither → skipped; future (not past-due) → untouched; already-completed → untouched. Requires local Supabase + the 20260611000000 migration.
- `convertTeamToBye.db.test.ts` - **Drop team to BYE (pre-season).** Exercises `convertTeamToBye()` against local Supabase: reshapes an active team to the canonical bye shape (status='bye', captain cleared, name 'BYE', roster released), and asserts all three guards reject (non-active team, season already has a bye, any match already played).
- `startMatchWhenBothLineupsLocked.db.test.ts` - **Match start trigger.** In a rolled-back transaction: first lock leaves `started_at` NULL, second lock sets it (either order), lock → unlock → other lock does not, and a tiebreaker unlock → re-lock keeps the original start.
- `teamHandicapBonus.db.test.ts` - **Team bonus against the real database.** Regular-week match home 4–0 → +2; the same teams in a PLAYOFF week → 0; a league set to `reduced` → +1 (and still 0 in playoffs).
- `dropTeamMidSeason.db.test.ts` - **Drop team mid-season (atomic RPC).** Exercises `drop_team_mid_season()`: withdraws a team that has already played (past results preserved) and replaces it with a fresh BYE on every remaining match, asserting upcoming opponents get bye weeks and the operation is atomic. Requires local Supabase + the 20260611000001 migration.
- `applySeasonLengthChange.db.test.ts` - **Change season length (apply).** DB-backed coverage of `applySeasonLengthChange()`: lengthen appends weeks and generates their matches; shorten deletes only the unplayed tail (guarded). Requires local Supabase.
- `applySeasonStartChange.db.test.ts` - **Change season start date (apply).** DB-backed coverage of `applySeasonStartChange()`: later/earlier moves around a fixed holiday, match bindings kept, season + league dates updated, other seasons untouched, locked once a match has started; all or nothing (a failure halfway changes nothing and names the step), out-of-date plans and other seasons' weeks refused, sweep auto-forfeits cleared. Requires local Supabase.
- `scheduleDecoupleMigration.db.test.ts` - **Schedule decouple migration (B1).** Verifies the `week_type` CHECK accepts regular/blackout/playoffs and rejects the dropped `season_end_break`, and that a blackout stores its label in `notes`. Requires local Supabase.
- `teamSchedulePosition.db.test.ts` - **schedule_position persistence.** Verifies the `teams.schedule_position` column (migration 20260611000002) is written at matchup creation so season-length changes can re-pair correctly. Requires local Supabase.
- `byeMatchTableAssignment.db.test.ts` - **BYE matches get no table.** Builds a league + venue (3 tables) + a week of three matches (real / real-vs-BYE / real) and calls `assign_tables_for_week()`, asserting the real matches get tables 1 and 2 and the BYE match gets none (and burns no slot). Requires local Supabase + the 20260615000000 migration.
- `rulesPageEvents.rls.test.ts` - `rules_page_events` RLS + constraints (requires local Supabase)
- `houseRules.rls.test.ts` - `house_rules` RLS probes (requires local Supabase; full coverage deferred until seed fixtures land)
- `memberDesignations.db.test.ts` - **Designations Phase 1 (slice 4)** — the `member_has_designation` helper (active vs ended, no-member auth user) + the store's D3 active-uniqueness invariant and D4 catalog FK. Creates its own throwaway auth user + member. 7 tests.
- `messaging-phase1-conversations.rls.test.ts` - **Messaging Phase 1 / Unit 1** — schema verification: confirms `conversations.archived_at`, `conversation_participants.notification_mode`, `cannot_leave`, and the widened CHECK constraints all landed. 13 tests.
- `messaging-phase1-messages.rls.test.ts` - **Messaging Phase 1 / Unit 2** — schema verification: confirms `messages.is_system`, nullable `sender_id`, `messages_is_system_shape` CHECK, `members.profanity_onboarding_completed_at`, `members.deleted_at`. 9 tests.
- `messaging-phase1-postSystemMessage.test.ts` - **Messaging Phase 1 / Unit 3 helper 1/5** — DB-backed coverage of `postSystemMessage()`: inserts row with `is_system=true, sender_id=NULL`, rejects on missing conversation FK.
- `messaging-phase1-createTeamChat.test.ts` - **Messaging Phase 1 / Unit 3 helper 2/5** — DB-backed coverage of `createTeamChat()` (idempotency, roster→participants, captain `cannot_leave`, opening system message, FK errors).
- `messaging-phase1-createCaptainChat.test.ts` - **Messaging Phase 1 / Unit 3 helper 3/5** — DB-backed coverage of `createCaptainChat()`: dedups captains-also-on-staff (captain rule wins on `cannot_leave`), idempotent, posts opening message.
- `messaging-phase1-createSeasonAnnouncementsChat.test.ts` - **Messaging Phase 1 / Unit 3 helper 4/5** — DB-backed coverage of `createSeasonAnnouncementsChat()`: every distinct rostered player as `cannot_leave=true` participant, idempotent.
- `messaging-phase1-createOrgAnnouncementsChat.test.ts` - **Messaging Phase 1 / Unit 3 helper 5/5** — DB-backed coverage of `createOrgAnnouncementsChat()`: every distinct player across currently-active seasons in the org, past-season players excluded, idempotent.
- `messaging-phase1-unit7-polish.rls.test.ts` - **Messaging Phase 1 / Unit 7 (polish)** — verifies the polish migration (`20260513000001`): system-message INSERT keeps all participants' `unread_count` at 0, regular message INSERT still bumps non-senders, mixed system/regular sequence only counts the regular one, and the reworded `COMMENT ON COLUMN members.profanity_filter_enabled` mentions both minor enforcement (`minor` / `under 18` / `age`) AND the DOB fallback (`dob` / `date_of_birth`).
- `team-join-cascade.test.ts` - **Onboarding cascade / Unit 1** — schema verification for `20260529000001`: `teams.join_token` (uuid, NOT NULL, unique, backfilled distinct) + `team_join_requests` lifecycle table, status CHECK, both partial-unique guards (per-user dedup, per-spot race). 9 tests.
- `get-team-join-view.test.ts` - **Onboarding cascade / Unit 2** — exercises the `get_team_join_view` RPC: valid token → team/league/spots with open-vs-taken flags, unknown token → `{found:false}`, names-only projection (no contact-info leak), anon pre-auth callability, and `viewer_request_status` via a tx-scoped `request.jwt.claims`. 6 tests.
- `teamPlayersInPool.db.test.ts` - Team players join their organization's Player Pool: added on a team, previous → team keeping hide, removed-themselves stays removed, placeholder joins on registering, the page knows team players and staff, and the sweep left nobody out; staff join too (new staff, kept source/removal, sweep). 10 tests.
- `playerCodes.db.test.ts` - Player codes: a scanned open code gives exactly that player (and to a second scanner too), only for its purpose, reopening makes a new code, hiding erases it, 30-minute backstop, a made-up code finds nobody. 6 tests.
- `claimRace.db.test.ts` - Two claims of one placeholder at once (two real connections): the second waits; if the first fails it goes through, if the first wins it stops "not found" having changed nothing. 2 tests.
- `playerSearch.db.test.ts` - Player Picker search: pool finds its placeholder but not someone who left or another organization's; all = registered only; "first last" and player number match. 3 tests.
- `poolRequiredToPlay.db.test.ts` - The pool is required to play: leaving takes you off current teams only, a captain can't leave, asking to join rejoins, the page lists current teams, Edit Team's check (`fetchPlayersWhoLeftPool`) names exactly who left, clean-up left nobody stuck, placeholder merge + undo keep pool rows. 7 tests.
- `inviteToken.db.test.ts` - `ensureInviteToken` on the local DB: reusing a placeholder's auto-made invite fills in team, inviter and a fresh 7-day expiry; otherwise a new invite; other players' invites untouched.
- `inviteFromAnywhere.db.test.ts` - Onboarding 2.5 on the local DB: which organization a no-team invite names (own, else team's, else none); accepting adds them to its Player Pool (previous/opted-out become invited; prospect stays).
- `inviteStatuses.db.test.ts` - `fetchInviteStatuses` on the local DB: each player's newest invite with its token (the invite dialog's personal Share link), other players left out.
- `captainInviteClaim.db.test.ts` - Onboarding 2.3: a captain joining through their own invite (merge as invite_accept) becomes the team's captain, no join request filed.
- `joinRequestAlerts.db.test.ts` - Join request alerts on the local DB: captain with account gets the DM (staff don't); placeholder captain → staff get it; a claim names the spot; blocked pairs get no DM but the request is filed.
- `joinRequestConversations.db.test.ts` - `fetchJoinRequestConversations` on the local DB: only my two-person chat with the requester (not a group, a chat they left, or someone else's).
- `joinRequestSuggestedSpot.db.test.ts` - Onboarding 2.4 on the local DB: chosen spot wins; email (case/space-blind); the only same-name spot incl. the captain; two same-name spots → no guess; registered players and other teams never count; the feed carries it.
- `joinLinkFollowsSignup.db.test.ts` - Joining by link on the local DB (Ed 2026-12-27): signing up with the link's token files the request when the profile is created (none without a token, or with a dead one); `fetchMyJoinRequests` shows my waiting / turned-down requests only; `cancelMyJoinRequest` takes back only my own.
- `myInvitePools.db.test.ts` - Invite a Friend on the local DB: a player gets the pool they joined and their team's organization with link tokens, not one they opted out of; staff get their organization.
- `poolToTeam.db.test.ts` - Onboarding 2.6 on the local DB, signed in: placement lists playing teams with fullness (not a bye or finished season; none for non-staff); staff add a pool member; refusals for already on the team, not in the pool, a team not playing, non-staff.
- `playerCurrentTeams.db.test.ts` - Onboarding 2.7 on the local DB: a player's current teams are only this season's playing teams, with league name (not a finished season, not withdrawn); signed out is refused.
- `deviceHandoff.db.test.ts` - Onboarding 3.3 on the local DB: after a Device Handoff the captain is still the one signed in; the new account takes over the placeholder; a taken email and an already-claimed spot are refused in words.
- `inviteDetails.db.test.ts` - `fetchInviteDetails` on the local DB: a valid invite returns the placeholder name and the address it went to; a used or unknown invite returns a reason and no email.
- `inviteLanding.db.test.ts` - The invite landing data on the local DB: full invite signed out (nickname, venue, city, state, season, league, org); This isn't me with a real minted key declines and leaves the device's sign-in alone; another address's key can't; games per league exclude tiebreakers.
- `request-team-join.test.ts` - **Onboarding cascade / Unit 3** — exercises the `request_team_join` RPC guard matrix (not_authenticated / invalid_token / no_member / already_member / full / invalid_claim / spot_taken) + happy self-add, happy claim, idempotent already_pending. Each case runs under a tx-scoped JWT and rolls back. 11 tests.
- `playerPool.db.test.ts` - **Player Pool / U1** — builds two orgs per case in a rolled-back tx: new org gets an open pool; type/owner mismatch refused; misspelled search finds an open pool, not a closed one; link join = invited, search join = prospect; signed-out and closed-without-link refused; staff list has previous player + joiner but not the other org's player; non-staff gets `found:false`; hide + note creates a previous row, joining again un-hides; only the org's running leagues are kept, games saved; the "I joined" message is from the player to the LO with only the answers given, sent once (not on a changed answer, again after leave + rejoin); two LOs share one group chat; running leagues listed in calendar order. 14 tests
- `approve-join-request.test.ts` - **Onboarding cascade / Unit 4** — exercises `approve_join_request`: not_authenticated / invalid_action / not_found / already_handled / not_authorized + Decline, Add, Replace (real merge), no_placeholder, nullable-captain→staff path. Tx-scoped JWT, rolls back. 11 tests.
- `join-requests-for-approver.test.ts` - **Onboarding cascade / Unit 5 (read)** — exercises `get_join_requests_for_approver`: anonymous/no-member → []; captain sees labeled pending request; excludes non-pending + expired; non-approver sees nothing; de-dup when captain is also staff. Tx-scoped JWT. 6 tests.
- `approve-surface-roster.test.ts` - **Approve surface / richer cards (Unit 1)** — exercises `get_team_roster_for_approver` (captain row flagged + registered/claimable consistent; captain always present even when only in `teams.captain_id`; non-approver/anon → []) + the feed's new captain summary (`captain_is_placeholder` true on a placeholder-captain team, false on a registered-captain team). Tx-scoped JWT. 7 tests.
- `my-approved-join-requests.test.ts` - **Onboarding cascade / Unit 3 (notify)** — exercises `get_my_approved_join_requests` + `acknowledge_join_request`: anonymous → []; owner sees approved-unacknowledged with labels; pending excluded; acknowledge removes it; can't ack someone else's. Tx-scoped JWT. 6 tests.
- `join-link-distribution.test.ts` - **Onboarding cascade / Unit 7** — exercises `rotate_team_join_token` (captain/staff rotates; non-approver can't) + `get_org_teams_for_onboarding` (staff sees team+captain+token; non-staff → []). Tx-scoped JWT. 5 tests.
- `per-game-allocator-schema.test.ts` - **Scoring System Workshop — Per-Game Allocator Room Unit 1** — schema verification for the `per_game_allocators` table + cascade. 15 tests: 5 seeded officials (Percent 5-Man, 10-Point, 17-Point, 17-Point (Single Formula), Empty Starter) present with author_id IS NULL; 10-Point loser side is a labeled range; both 17-Points use `evaluate_expression` with the expected expression tree shape; CHECK rejects scope outside ('official','user'); CHECK rejects scope=user with NULL author_id; CHECK rejects scope=official with non-NULL author_id; tamper trigger blocks UPDATE on officials; tamper trigger blocks DELETE on officials; `preferences.per_game_allocator_id` is a nullable UUID; FK is ON DELETE RESTRICT to `per_game_allocators(id)`; resolved view exposes the new column. 2 tests skipped pending seeded auth.users fixture (user-row insert + FK RESTRICT-while-in-use).
- `17-point-smoke.test.ts` - **Scoring System Workshop — Per-Game Allocator Room Unit 8** — R10 acceptance through the LIVE path. 4 DB-touching tests: seeded 17-Point official exists; `loadPerGameAllocator(real_id)` produces a valid in-memory PerGameAllocator with the expected SideConfig shape; full pipeline DB row → loader → match-adapter → engine produces correct totals (home=48, away=37 for the [0,3,5,7,2] sequence); BOTH 17-Point templates (base+formula form AND single-formula form) produce identical totals — proves they're equivalent ways to express the same scoring. Uses `vi.mock('@/supabaseClient')` → `createTestClient()` to point the loader at the local supabase URL.

#### Messaging UI Components (`/components/messages/`)
- `ReadOnlyBanner.tsx` - **Messaging Phase 1 / Unit 6** — shadcn `Alert` that renders in place of the message composer when the current user can read but not post. Two reasons covered: `past-member` (left_at non-NULL) and `announcement-non-staff` (announcements channel viewed by a non-staff member). The composer is unmounted by `MessageView`, not just hidden by CSS.
- `__tests__/ReadOnlyBanner.test.tsx` - RTL test covering both `reason` values render distinct copy.
- `__tests__/ConversationList.profanity.test.tsx` - **Messaging Phase 1 / Unit 7** — RTL test covering the last-message-preview filter: filter ON censors profane previews while leaving clean ones and surrounding chrome intact, filter OFF renders raw, null/empty preview falls back to "No messages yet", unread-count badge is unaffected.
- `__tests__/MessageBubble.system-message.test.tsx` - **Messaging Phase 1 / Unit 7** — RTL test for the `isSystem` render branch: centered/italic/muted-foreground wrapper, no sender link / no timestamp / no read receipt even when those props are passed, profanity filter applies defensively when enabled, default variant unchanged when `isSystem` is omitted.
- `messageview/__tests__/useOutgoingMessages.test.ts` - **Messaging Phase 1 / Unit 8** — Unit tests for the optimistic-outgoing hook: `addPending` returns unique clientIds and appends a `sending` entry; `markFailed` flips status + records error; `markPending` clears the error on retry; `remove` deletes by clientId while preserving order; unknown-id mutators are no-ops. 6 cases.
- `messageview/__tests__/MessageList.outgoing.test.tsx` - **Messaging Phase 1 / Unit 8** — RTL test for the inline-failed-send rendering: pending outgoing entries render as normal user bubbles after the confirmed messages, failed entries render as the destructive failed-variant `MessageBubble` with error + Retry button (click invokes `onRetryOutgoing(clientId, content)`), multiple failed entries render independently (eggs AND bacon both visible + retryable), mixed pending+failed render in order, empty state only shows when both confirmed AND outgoing are empty. 7 cases.
- `CreateTeamChatPrompt.tsx` - **Messaging Phase 1 / Unit 3 helper 6/6** — captain manual-fallback prompt above the Messages conversation list. Shows one card per captained active-season team that lacks an auto-managed chat. Clicking creates the chat via `createTeamChat()` and auto-selects it.

#### Messaging Hooks (`/api/hooks/`)
- `useMessageComposerStatus.ts` - **Messaging Phase 1 / Unit 6** — TanStack Query hook. Returns `{ readOnly, reason }` for a conversation. Looks up the current user's participant row + (for announcement channels) their `organization_staff` membership. Consumed by `MessageView` to choose between `MessageInput` and `ReadOnlyBanner`.
- `useCaptainTeamsMissingChat.ts` - **Messaging Phase 1 / Unit 3 helper 6/6** — TanStack Query hook. Returns the list of teams the current user captains in an active season that lack an auto-managed team chat. Used by `CreateTeamChatPrompt`.
- `messaging-phase1-season-activation.rls.test.ts` - **Messaging Phase 1 / Unit 4** — DB-backed coverage of the season-activation trigger: team chats per team, captain chat, season + org announcements, idempotent re-fire, no-fire on non-status UPDATEs, no-fire when status flips away from active.
- `messaging-phase1-roster-triggers.rls.test.ts` - **Messaging Phase 1 / Unit 5** — DB-backed coverage of the four roster/captain lifecycle triggers: INSERT (join + msg only on real inserts), DELETE (deferred constraint trigger; sets `left_at` and posts "left" only on real removals, silent on wholesale-replace), captain change (cannot_leave flip in team + captain chats; multi-team captain edge case), member soft-delete. **Note:** the three messaging DB-backed test files race each other under default vitest file parallelism — run with `--no-file-parallelism` when executing the full directory.
- `brackets.lifecycle.db.test.ts` - **Tournament bracket tool / Unit 3** — lifecycle tests for the write RPCs (`start_bracket` + `advance_bracket_winner`), driven via raw `pg`: tree persists with pointers resolved + bracket goes live; advance propagates winner→next and readies the next match; terminal completion flips the bracket to `complete`; the guard makes a duplicate/conflicting advance a no-op; a non-participant winner is rejected; double-elim loser drops into the losers bracket; grand-final reset activates on an LB-champ win and is removed on a WB-champ win. 7 tests.
- `brackets.reopen.db.test.ts` - **Tournament bracket tool / reopen (undo)** — `reopen_bracket_match`: clears a decided match's winner (→ ready) + pulls the advanced player back out of the next match (→ pending); the downstream guard refuses when a later match was already played; reopening the terminal match flips the bracket complete→live; no-op on a not-complete match. 4 tests.
- `brackets.sweep.db.test.ts` - **Tournament bracket tool / Unit 7** — close-tombstone + inactivity sweep: `sweep_stale_brackets` hard-deletes closed + past-idle brackets and cascades to children, while keeping a recently-active live bracket AND a just-touched setup bracket (the "setup trap" — never sweep an organizer mid-configuration); a truly-abandoned setup bracket (idle past threshold) IS swept. 5 tests.
- `rooms.schema.db.test.ts` - **Game Room / Unit 1** — publication + replica identity for `rooms`/`room_phones`, cascade + unique (room, device), every branch of `room_validate_tables` (names what is missing), anon has no EXECUTE on any room RPC and authenticated has none on the helpers
- `rooms.create.db.test.ts` - **Game Room / Unit 1 + Room Race Unit 2** — `create_room` via REAL authenticated clients: player → free room ok / shared → `not_a_host`; operator WITHOUT the Host designation → `not_a_host`; ended Host → `not_a_host`; Host or developer → shared ok + `is_host`; every bad-table reason writes nothing; the per-owner cap (`room_cap_per_host()`) counts free + shared, refuses `too_many_rooms` with `max`, frees on `close_room`, and holds under two concurrent creates; `game-room-sweep` job + `sweep_stale_rooms` are gone; not signed in → `not_signed_in`
- `rooms.join.db.test.ts` - **Game Room / Units 1 + 8** — `join_room` (not_found / not_shared / rejoin same device / second device = new row); HOUSE seats (a seat = a SCREEN, host's included): host + 3 screens fill the 4-seat house, 5th `full` with the picture; host's own 2nd–4th screens are seats ("thirty tablets get no pass"); guest's 2nd screen = 2nd seat, same screen re-opening = free; screens in room A count against room B, ONE device in both rooms = TWO seats, 5th refused at either door; a host-friend is just a screen with their own house untouched; `is_host` = owns; aged-out screen frees its seat; heartbeat refresh + room bump threshold; not_in_room; not_signed_in. Four test clients + a raw "stranger" row; `beforeEach` empties the house
- `rooms.host.db.test.ts` - **Game Room / Unit 1** — `set_room_game` wipes exactly this room's rows + a refused switch leaves the old game intact; `set_room_settings` no wipe; host-only guards; `set_room_shared` opens the door in place; `close_room` cascades and reads say `{found:false}`; `get_room` ≡ `get_room_by_token`
- `roomRaces.db.test.ts` - **Room Race / Unit 4** — open once (host home, earliest guest away, goals = base), idempotent re-open, `need_opponent` / `missing_setting` / `not_in_room`, Run it back request → accept / deny / simultaneous-request = accept, `close_room` leaves no races, `owns_race=false` survives, direct client insert/delete denied
- `roomCoinFlips.db.test.ts` - **Game Room / Unit 6** — the flip's trust boundary on the real DB: table passes the plug-in contract (`create_room` accepts it; published; replica full); call → throw sets heads|tails ONCE (second throw `already_thrown`); throw before call `no_call`; caller throwing `not_flipper`; flipper calling `not_caller`; `bad_call`; call changeable until the throw, frozen after; start refuses `same_phone` / `phone_not_in_room` / `not_in_flip`; room delete cascades flips; anon revoked
- `rooms.queries.db.test.ts` - **Game Room / Unit 3** — the client query functions against the real DB: `getMyRooms` joined select (once per room, newest first, host flag), `getRoom`/`getRoomByToken` → state, then `null` after close
- `myTeamsOrgs.queries.db.test.ts` - **My Teams by organization** — `fetchMyPlayerPools` lists only pools the player joined and hasn't left (not 'previous', not opted out, not someone else's); `getPlayerTeams` carries the league's organization and its pool (id, type, open). Creates and deletes its own three orgs
- `playerPool.queries.db.test.ts` - **Player Pool / U2** — the query + mutation modules through the app client: staff get their own pool and `null` for another org; search finds the org, closing removes it, the link still opens it; a player joins by link (non-staff can't open/close or list), staff see + hide them (source invited), the player leaves (opted out); a player joins with no answers, picks a running league + a game, and `sendPlayerPoolHello` delivers the message to the operator. Creates and deletes its own two orgs
- `roomsFixtures.ts` - Shared fixtures for the room tests: `room_test_widgets` (meets the whole plug-in contract) + four tables that each break one rule; `rpc()` / `createRoomAs()` helpers; `grantRoomHost()` / `revokeRoomHost()` give and take back the Host (or developer) designation with tagged rows, since no seed user holds one; not a test file
- `race.engine.db.test.ts` - **Race engine + Room Race Unit 3** — `create_race` / `start_race` / record / confirm / vacate under simulated JWTs, each case in a rolled-back transaction. Starting is propose / confirm: a proposal leaves status `created` with no game 1 and `first_breaker_side` NULL; the proposer may change it; the other player confirming the same side starts the race; a different side is refused `not_your_proposal` with the proposal kept; non-player `not_in_race`; late taps `already_started`; winner-breaks still decides game 2. `startRace()` helper does both taps for every other test. Also linear play (reverse 5, 4, 3), finish/un-finish, and grants (anon/PUBLIC revoked, `race_advance` client-unreachable)
- `brackets.schema.db.test.ts` - **Tournament bracket tool / Unit 1** — schema verification for `brackets`/`bracket_participants`/`bracket_matches`: default columns (status=setup, seeding=seeded, uuid share_token), CASCADE delete of children, format/status/side CHECK rejections, unique share_token + unique (bracket_id, seed), realtime publication membership + `REPLICA IDENTITY FULL`, and the `get_bracket_share` RPC (names-only, `{found:false}` on unknown token, no created_by/member_id leak). 10 tests.
- `brackets.paid.schema.db.test.ts` - **Tournament PAID foundation / Unit A1** — the paid columns on `brackets`: free-tier inserts unaffected (tier defaults free, premium_features empty, no card), a paid tournament persists with premium features + game_type (card lives on the player, not here), the tier CHECK rejects unknown values, the tier↔premium_features invariant (a premium feature on a free bracket is rejected / allowed when paid), and the inactivity sweep stays tier-agnostic (both tiers disposable). 6 tests.
- `bracket.hopper.db.test.ts` - **Tournament PAID foundation / Unit C1** — hopper + roster: admitting a registered player (hopper→official) auto-adds a sticky roster row (trigger); eject leaves the roster intact; one registered identity per bracket (UNIQUE); multiple walk-ups (member_id NULL) allowed; walk-up admission creates NO roster row (registered-only). 5 tests.
- `bracket.join.db.test.ts` - **Tournament PAID foundation / Unit C2** — the self-add join RPC (`join_bracket_hopper`) branch logic: unknown token → `not_found`; a valid token on a bracket past setup → `not_accepting`; a valid setup token with no session → `not_signed_in` (proves anon cannot self-add). 3 tests (authed happy path covered by the mutation wiring + manual pass).
- `payment_methods.schema.db.test.ts` - **Tournament PAID foundation / per-player card-on-file** — `payment_methods`: a card saves with defaults (is_default true), at most one DEFAULT per member (partial-unique), a second NON-default card is allowed, the member FK is enforced, and `brackets.payment_method_id` nulls out when the card is deleted (SET NULL, so a paid tournament never dangles). 5 tests.
- `helpers/tieFixture.ts` - Shared throwaway tied-match fixture (locked match lineups; repeated letters = double duty) + exact cleanup, for the tiebreak DB tests.
- `tiebreakLineupFlow.db.test.ts` - **Tiebreak record / Unit 3** — reorder onto the tiebreak lineup with a double-duty player in two slots, lock copies the order onto the tiebreak games then locks, unlock reopens; the match lineup stays byte-identical across the whole flow. 3 tests.
- `tiebreakHandicapParity.db.test.ts` - **Tiebreak record / Units 4–5 PARITY** — for 2-1, 2-0 (game 3 unplayed) and a double-duty tie, every player's handicap tally (all leagues, league-scoped, short window) and handicap are IDENTICAL between the old world (overwritten rows, frozen old code) and the new (real results + resolved record); the new code also matches the old on pre-record ties; a winner gains exactly one win per slot; resolving keeps the game rows untouched and is idempotent. Mutation-checked (removing the credit or allowing the double count both fail it). 12 tests.
- `matchRowNarrowing.db.test.ts` - **Status lists vs database constraints** — `MATCH_STATUSES`, the three match results, and `TEAM_STATUSES` must equal the values their CHECK constraints allow; guards the trust `narrowMatchRow` places in them. 3 tests.
- `helpers/legacyHandicapHistory.ts` - FROZEN copy of the pre-Unit-5 handicap history + tally — the parity reference. Never edit to match new behavior.
- `helpers/tiebreakScenario.ts` - A tied match with 180 regular games, playable in the old world (overwrite) then moved to the new (real results + resolved record).
- `createTiebreakerRecord.db.test.ts` - **Tiebreak record / Unit 2** — a tie creates one tiebreaker + two lineups seeded from the match lineups (only `players_per_side` slots), the match lineup rows stay byte-identical (still locked, same locked_at), and re-firing creates nothing and keeps a captain's chosen order. jsdom; own fixture, cleaned up in afterAll. 3 tests.
- `tiebreakRecords.schema.db.test.ts` - **Tiebreak record / Unit 1** — insert + read back, one tiebreaker per match, games_needed ≤ game_count, deleting a match removes its tiebreaker + lineups, both tables on realtime. Each test runs in a rolled-back transaction (leaves no data). 5 tests.
- `gameConfirmations.schema.db.test.ts` - **Many-eyes Layer-2 / Unit 1 + Phase 2 Amendment A** — schema verification for the append-only `game_confirmations` table: exists + on the `supabase_realtime` publication, full-vouch insert defaults (`action='confirm'`, `created_at`), `action='vacate'` marker accepted, side/action CHECK rejections, FK rejections (game_id, confirmer_id), snapshot `winner_team_id` is FK-free (history must not mutate on team delete), `match_games` officiality columns left intact, and the Amendment A column (`is_initiator` boolean, default false, accepts true, NO unique constraint — multiple initiators per side allowed). 13 tests.
- `membersNavFavorites.db.test.ts` - `members.nav_favorites` is a nullable `text[]` defaulting to NULL; a list round-trips and `[]` stays distinct from NULL. 2 tests.
- `fetchAllRows.rowCap.db.test.ts` - Proves PostgREST's row cap against a real PostgREST: an unpaged select over 1,001 rows returns 1,000 with `error === null` (the first test deliberately asserts the BUG, so if the hazard ever disappears we are told), and `fetchAllRows` returns all 1,001 — with a count, without one, and at page size 100, with no duplicate ids. Uses `app_logs` as the fixture since it has no required FKs. 4 tests.
- `appendConfirmation.db.test.ts` - **Many-eyes Layer-2 / Unit 2** — behavior of `appendConfirmation` against the local DB: confirm append carries the full snapshot, append NEVER modifies the `match_games` row (officiality preserved), exact re-tap no-op + change-of-mind new row, extra witnesses accrue without touching `match_games`, vacate marker recorded, finalized match no-op, missing confirmer no-op, and a failure is swallowed (best-effort, never throws). 9 tests.

#### Test Utilities (`/test/`)
- `setup.ts` - Test environment setup (also resets the shared back-arrow double-tap lock after each test)
- `utils.tsx` - Test helper utilities, including `pauseBetweenTaps()` for tests that tap the same button twice on purpose
- `vitest-setup.d.ts` - Vitest type definitions
- `dbTestUtils.ts` - Supabase/pg clients + `executeSql` for the `db` test project. Test clients are session-isolated (`persistSession:false` + a per-user `storageKey`) — under jsdom two clients otherwise share one localStorage slot and the second sign-in silently overwrites the first `requireSeed(value, what)` fails a test loudly when the row it needs is missing (replaces the old warn-and-return "skip").
- `onboardingFixtures.ts` - Builds a placeholder-captain (or staff-captained) team with roster room for the onboarding-cascade DB suites, so they stop hunting the shared seed for shapes it does not contain

---

### 📄 Pages & Routes

#### Static Pages
- `about/About.tsx` - Public About page: skimmable feature lists (bold title + short explanation) for players, league operators, tournaments, what's next; then pricing, philosophy
- `about/Pricing.tsx` - Pricing breakdown page (fee, How Payment Works steps, two worked examples, FAQ). Tested in `about/Pricing.test.tsx`
- `about/PricingExampleCard.tsx` - One worked pricing example: setup, platform cost, dues, % of prize pool, week-1 result; numbers from `pricingMath`
- `about/PrivacyPolicy.tsx` - Public privacy policy at `/privacy` (required by Google/Facebook OAuth review)
- `pages/Home.tsx` - Public landing/home page: "Go to My Teams" for members; Sign in / Create account for visitors; "Find a League" + "Find a Tournament" (Coming Soon) first, then Run Your Own League + Rules + Learn + About cards
- `pages/Home.test.tsx` - Run Your Own League card shows signed out; members get the My Teams button
- `dashboard/Dashboard.tsx` - Main dashboard

#### Dev-Only Pages (`/dev/`) — `import.meta.env.DEV` only, unlinked
- `dev/DevOnly.tsx` - Route guard rendering children in development only; redirects to home otherwise
- `dev/RLSTestPage.tsx` - Manual RLS INSERT/DELETE policy testing at `/dev/rls-tests`

#### Player Pages (`/player/`)
- `MatchLineup.tsx` - Match lineup editor
- `MyMatch.tsx` - Live-match jump-in landing page (PLACEHOLDER — real detection + jump-in is a backlog item)
- `MyTeams.tsx` - Player's teams overview, grouped under each team's organization (the name opens its page; pool-only organizations get a heading, above the no-teams card). Back goes to Home. Test: `MyTeams.orgGroups.test.tsx`
- `MyTeams.joinRequests.test.tsx` - My Teams: "N join requests waiting" marker on teams I captain; it opens that team's Join requests window.
- `groupTeamsByOrg.ts` + `groupTeamsByOrg.test.ts` - Pure grouping for My Teams: teams under their organization in team order, then pool-only organizations; links only a pool page the player can open
- `OrgGroupHeading.tsx` + `OrgGroupHeading.test.tsx` - My Teams organization heading: plain name, or a link (with chevron) to `/pool/:poolId` whose Back returns to My Teams; "No team yet" line for pool-only
- `NoTeamsCard.tsx` + `NoTeamsCard.test.tsx` - My Teams empty state: **Scan a code** first (join at the venue by the captain's team QR, Ed 2026-12-27), then Find a League (`/find`) and the Home page
- `PlayerStats.tsx` - Personal stats landing page (PLACEHOLDER — real build-out is a backlog item)
- `ScoreMatch.tsx` - Match scoring interface
- `TeamSchedule.tsx` - Team schedule view
- `SpectateLiveMatches.tsx` - League-scoped spectator view: lists currently-live matches in a league.
- `SpectateMyLiveMatches.tsx` - Spectator view scoped to the current user's teams' live matches.
- `SpectateMatchCard.tsx` - Per-match card used inside the spectate pages; routes through `UnifiedScoreboard`.
- `SpectateMatchCard.test.tsx` - A card that can't draw a scoreboard says "couldn't load" or "waiting for lineups" instead of spinning forever.

#### Operator Pages (`/operator/`)

**Dashboards & Overview**
- `OperatorDashboard.tsx` - Main operator dashboard. "Need Help?" card's "Operator Handbook" link points at `/learn`.
- `OperatorWelcome.tsx` - Welcome screen

**Learn hub** (moved to `src/pages/` in 2026-05-29 rename — visible to all signed-in users, not just operators):
- `src/pages/Learn.tsx` — Phase 1 Learn hub at `/learn`. Page shell + Glossary section. Was `src/operator/OperatorLearn.tsx` at `/operator-learn`.
- `src/pages/Learn.test.tsx` — Learn page has a way out: back arrow to Home (visitor) or My Teams (member).
- `src/pages/learn/GlossaryView.tsx` — search input + 3-state UI (single-entry on deep-link, browse on direct nav, search filtered when typing).
- `src/pages/learn/GlossaryEntry.tsx` — single entry render: canonical heading + aliases ("also called: …") + shortDef + longDef + related links.
- `src/pages/learn/__tests__/GlossaryView.test.tsx` — 6 tests covering the 3-state UI and the alias-match subtitle.

**League Management**
- `LeagueDetail.tsx` - League details page
- `LeagueRules.tsx` - League rules management
- `LeagueSettings.tsx` - General league settings page (linked from the League Settings card on `LeagueDetail`). Mounts `AllocatorPicker` card from the scoring-workshop room (Unit 7).
- `LeaguePlayoffSettings.tsx` - League-scoped playoff configuration page.
- `LeagueDuesPage.tsx` - **Dues Roster** page (`/league/:leagueId/dues`, operator-gated). Lists the league's current-season roster with each player's annual-dues status (calendar-year), a paid/unpaid summary, and an All / Unpaid-only filter. Rows are `PlayerNameLink`s so dues can be marked paid inline. Reached from the Finances card's Dues button. Query: `api/queries/duesRoster.ts`; rows: `components/operator/DuesRosterList.tsx`.

**Scoring System Workshop (`/operator/scoring-workshop/`)**

The workshop building. One sub-folder per module room. Each room owns a list page + editor + data hook + save-time guard, with optional league-side pickers. First room shipped 2026-06-04.

- `per-game-allocator/AllocatorRoomPage.tsx` - **Per-Game Allocator Room** page container. Mounted at `/operator/scoring-workshop/per-game-allocator` (lazy-loaded, withOperator-gated). List ↔ editor mode switching.
- `per-game-allocator/AllocatorList.tsx` - Two-section list: read-only "Templates" (officials) + editable "Yours" (user-scope rows). Clone / Edit / Delete actions.
- `per-game-allocator/AllocatorEditor.tsx` - Editor: name + description + two `SideEditor` blocks + save-time guard.
- `per-game-allocator/SideEditor.tsx` - Reusable side component. Four peer kinds: Fixed number / **State-bag value (R11 first-class)** / Scorer-input range / Formula recipe. Switching kinds resets irrelevant SideConfig fields.
- `per-game-allocator/useAllocatorRoom.ts` - Data hook: list officials + user's own, clone, upsert, delete against `per_game_allocators`. App-layer visibility (RLS is the eventual real protection).
- `per-game-allocator/saveTimeGuard.ts` - First of four guard layers between save and runtime. Runs `validatePerGameAllocator` + synthetic 5-game dry-run through `evaluatePointsSystem`. Refuses to save on validator rejection / dry-run throw / non-finite totals.
- `per-game-allocator/AllocatorPicker.tsx` - League-side picker (Unit 7). Mounted on `LeagueSettings`. Lists officials + user's variations + "Use prepackaged default" (NULL). On select runs `applyTimePreview`; on Apply upserts `preferences.per_game_allocator_id` for the league.
- `per-game-allocator/applyTimePreview.ts` - Pure helper. Validates the variation (Unit 3 args-shape), builds the league's prepackaged composition, swaps the slot, runs `evaluatePointsSystem` over a synthetic 5-game match with reasonable default prefs. Returns `{ok, warnings}` or `{ok:false, reason}`.
- `per-game-allocator/__tests__/saveTimeGuard.test.ts` - 7 tests covering happy paths (fixed/fixed, fixed/range, 17-point formula, read_state_var) + Unit 3 rejection cases (unregistered op, missing required arg, type mismatch).
- `per-game-allocator/__tests__/applyTimePreview.test.ts` - 7 tests covering clean preview for fixed/formula variations against 10-Point + Percent 5-Man compositions, unknown calculator rejection, structural-failure blocks Apply.
- `per-game-allocator/FormulaBuilder.tsx` - Thin perspective-aware wrapper around the shared `_shared/ExpressionBuilder` (resolves Winner/Loser labels).
- `_shared/ExpressionBuilder.tsx` - **Perspective-free expression builder widget** shared by the allocator's `FormulaBuilder` and the trigger workshop's `ActionBuilder`. Owns the cursor + token model.
- `trigger/TriggerRoomPage.tsx` - **Trigger workshop** page container (`/operator/scoring-workshop/trigger`). Second standalone module workshop. List ↔ editor.
- `trigger/TriggerList.tsx` - Yours + Templates sections (clone / edit / delete).
- `trigger/TriggerEditor.tsx` - name + description + TYPE + `ConditionBuilder` + `ActionBuilder` + RE-ARM + save-time guard.
- `trigger/ConditionBuilder.tsx` - Always | Compare condition editor (plain-English comparators, state-bag operands).
- `trigger/ActionBuilder.tsx` - Target picker (home_points / away_points) + value (fixed number OR expression via the bare `ExpressionBuilder`).
- `trigger/availableData.ts` - Universal-only state-bag registry for triggers + `TRIGGER_WRITE_TARGETS` whitelist + `triggerLabelForVar`.
- `trigger/useTriggerRoom.ts` - Data hook (list officials + own, clone, upsert, remove) against `triggers`; synthesizes default fire-order on load.
- `trigger/saveTimeGuard.ts` - `validateTrigger` (with write-target whitelist) + synthetic dry-run through `evaluatePointsSystem` before save.
- `trigger/__tests__/availableData.test.ts` - 11 tests: universal-only registry + write whitelist.
- `trigger/__tests__/saveTimeGuard.test.ts` - 9 tests: accepts the four seeded official patterns; rejects empty name / out-of-whitelist target.

**Playoffs**
- `PlayoffSetup.tsx` - Playoff **review** page (`/playoffs`). Place-only (never team names/standings): three states — no-playoffs (terminal "doesn't run playoffs") / set-up (editable place-rule via `PlayoffBracketPreviewCard` + status line + tucked-away format edit) / locked (matchups set → view-on-schedule + Reset). Fills in automatically when the season completes (honors the configured pairing); manual override + safe reset. Tests: `PlayoffSetup.test.tsx`, `playoffGenerator.pairing.test.ts`, `__tests__/database/playoffMatchups.db.test.ts`.
- `PlayoffsSetupWizard.tsx` - Entry-point for the playoff setup wizard flow.
- `OrganizationPlayoffSettings.tsx` - Org-default playoff settings page.

**Player Management**
- `PlayerManagement.tsx` - Operator player-management page: pick a player (Player Picker field, Player Pool / All players), then edit, merge placeholders. Test: `PlayerManagement.picker.test.tsx`

**Components (`/operator/components/`)**
- `AttachPlaceholderDialog.tsx` - Dialog to attach an existing placeholder to a team.
- `OrgPlaceholdersCard.tsx` - Card listing org-owned placeholder players (merge / archive / remove); orchestration only.
- `orgPlaceholders.ts` - Shared `OrgPlaceholderRow` type + `fetchOrgPlaceholders` RPC helper for the placeholders surface.
- `PlaceholderRow.tsx` - One active placeholder row (compact header + expand to detail + Attach/Remove). Extracted from OrgPlaceholdersCard.
- `ArchivedRow.tsx` - One archived placeholder row (compact + Restore). Extracted from OrgPlaceholdersCard.
- `RemovePlaceholderDialog.tsx` - Confirmation dialog before removing a placeholder.
- `UnmergePlayerDialog.tsx` - Undo-merge dialog (restores a placeholder from the merge snapshot).

**Season & Schedule Management**
- `SeasonCreationWizard.tsx` - Season creation wizard
- `ScheduleSetup.tsx` - Schedule setup component
- `ScheduleSetupPage.tsx` - Schedule setup page
- `ScheduleView.tsx` - Schedule view
- `SeasonScheduleManager.tsx` - Season dates page (blackouts, holidays, season length, start date) at `/league/:leagueId/season/:seasonId/schedule`; the old `.../manage-schedule` address redirects here
- `components/ChangeSeasonLengthDialog.tsx` - Operator dialog to lengthen/shorten an existing season (before the week-5 lock); calls `applySeasonLengthChange`
- `../utils/seasonLengthEdit.ts` - Pure season-length eligibility (week-5 lock) + [10,52] bounds/classification
- `../utils/applySeasonLengthChange.ts` - Lengthen (append weeks + generate matches) / shorten (guarded tail delete) for an existing season
- `components/ChangeStartDateDialog.tsx` - Operator **Change Start Date** button + dialog on the season dates page (same night of the week; locked once games are played); calls `applySeasonStartChange`. Tested in `ChangeStartDateDialog.test.tsx`
- `components/InlineChangeButton.tsx` - Small change control that sits on the same line as a value in the season dates summary box (Change Start Date / Change Season Length); a blue "Change" link on phones, an outline button on wider screens
- `../utils/seasonStartChange.ts` - Pure start-date move: play weeks + season-end break re-walk from the new first night around fixed holidays; holidays outside the season dropped. Tested in `seasonStartChange.test.ts`
- `../utils/applySeasonStartChange.ts` - Sends a start-date move to the `change_season_start_date` database function (all or nothing), turns its refusals into plain messages (SCH-01/02 for real failures), and `seasonHasPlay` lock check
- `../utils/applySeasonStartChange.test.ts` - What the operator reads on failure: the "Sorry, we ran into a problem... (code SCH-0x)" message for real failures, a plain sentence (no code) for refusals
- `SeasonSchedulePage.tsx` - Season matchups page; renders **derived** week labels (`deriveWeekLabels`, no stored `week_name`). Operator-only **"Export for LMS"** button downloads the schedule as a two-sheet .xlsx matching CSI/FargoRate LMS's import (see `/utils/lmsExport/`).
- `../pages/SeasonOverview.tsx` - **Season Overview** — read-only at-a-glance schedule for players AND the LO at `/league/:leagueId/season/:seasonId/overview` (`withMember`). One compact block per playing night: derived week # · date · matchups (home vs away) · venue. Reuses `getSeasonSchedule` + `deriveWeekLabels` (no new data plumbing). First consumer of the derive-don't-store week-label model.
- `../utils/scheduleDisplayUtils.ts` → `deriveWeekLabels(weeks)` - Derives every week's display label ("Week N" by regular-week position, blackout→its label, playoffs→"Playoffs[ Week k]") from a loaded week list; the single source of truth for week numbers, replacing stored `week_name`. Tested in `src/__tests__/unit/deriveWeekLabels.test.ts`.

**Team & Venue Management**
- `TeamManagement.tsx` - The standalone `/manage-teams` edit page — now a ~100-line thin wrapper: page chrome (header + footer) around `TeamManagementContent`. (Decomposed from an 860-line god-component.)
- `TeamManagementContent.tsx` - The reusable Manage Teams editing area with NO page chrome — wires the data hook + the focused logic hooks + derived stats into the panels + modals, and exposes a `renderFooter` slot so each wrapper (edit page vs season-setup step) supplies its own exit. Shared by both contexts.
- `SetupTeamsPage.tsx` - The season-setup chain's Teams step (`/league/:leagueId/season/:seasonId/setup-teams`): same `TeamManagementContent` as the edit page, but footer = "Save & Exit → league" + "Continue → Playoffs." The setup chain (`SeasonCreationWizard` → here → `PlayoffsSetupWizard` → `ScheduleSetupPage`) points here, so the standalone edit page stays free of playoffs knowledge. See `docs/conventions/standalone-vs-flow-pages.md`.
- `team-management/SetupSummaryCard.tsx` - Presentational "Setup Summary" card (league type, venue/table counts, teams-vs-max).
- `team-management/VenuesPanel.tsx` - Presentational "League Venues" section (select-all, per-venue assign toggle + table-limit entry, empty/add-venue state); derives assigned/capacity/teams-at-venue from its props.
- `team-management/TeamsPanel.tsx` - Presentational "Teams" section (Add Team + its guards, Import-from-last-season, open-BYE warning, empty states, team list).
- `team-management/teamSetupStats.ts` - Pure `computeTeamSetupStats` — league type, table capacity, max-teams ceiling, and open-BYE derivation.
- `team-management/useVenueAssignment.ts` - Venue-side logic hook (assign/unassign, select-all, table-limit modal, venue creation) + its state.
- `team-management/useTeamActions.ts` - Team-side logic hook (editor modal state, delete with match-count guard, row expansion, default name).
- `team-management/useTeamImport.ts` - "Import from Last Season" hook (confirm + read prev-season data; copy still stubbed).
- `TeamEditorModal.tsx` - Team editor modal: filled roster spots + one "+ Add a player" button (opens `AddRosterPlayerDialog`); checks for players who left the Player Pool before saving. Tests: `TeamEditorModal.leftPool.test.tsx`, `TeamEditorModal.addPlayer.test.tsx`
- `AddRosterPlayerDialog.tsx` - Edit Team's "Add a player" (full screen on phones): Player Picker over the organization's pool, Scan player first, + Placeholder as the fallback. Test: `AddRosterPlayerDialog.test.tsx`
- `ConfirmAddPlayerDialog.tsx` - "Add {name} to your team?" Confirm / Cancel after a pick or scan; on an existing team Confirm saves right away and Edit Team stays open
- `VenueManagement.tsx` - Venue management
- `VenueLimitModal.tsx` - Venue table-limits modal (chrome only; logic in useVenueTableLimits)
- `useVenueTableLimits.ts` - Hook holding the venue table-limits state machine (enabled sizes, blocked tables, fill order, capacity, save). Extracted from VenueLimitModal.

**Administration**
- `OrganizationSettings.tsx` - Organization settings
- `ReportsManagement.tsx` - User reports management

**State Management**
- `wizardReducer.ts` - Wizard state reducer

#### Standalone Pages (`/pages/`)
- `AdminReports.tsx` - Admin reports dashboard
- `Messages.tsx` - Messaging page — also mounts the Unit 9 `ProfanityOnboardingModal` on first open (gated by NULL `profanity_onboarding_completed_at`).
- `PlayerProfile.tsx` - Player profile page
- `Standings.tsx` - Standings page (team rankings + win/loss/points/games).
- `TopShooters.tsx` - Top shooters page (per-player aggregated stats).
- `TeamStats.tsx` - Team stats page (per-team aggregated stats).
- `FeatsOfExcellence.tsx` - Feats-of-excellence page (break-and-run, special achievements).
- `MatchDataViewer.tsx` - Raw match-data viewer (developer / advanced view).
- `HandicapLookupTest.tsx` - Dev/test page for exercising the handicap lookup engine.

#### Auth Pages (`/login/`)
- `Login.tsx` - Login page
- `EmailCodeStep.tsx` + `EmailCodeStep.test.tsx` - The sign-in code box; takes any code length Supabase allows (6-10 digits, a per-project setting), so an 8-digit code can be typed.
- `RegisterRedirect.tsx` - `/register` kept only for old links: an invite (`claim` + `token`) goes to /claim-player, anything else to sign-in worded for a new account (`/login?new=1`, keeps `?redirect`). The password sign-up page is retired (onboarding 2.1b).
- `registerForwardPath.ts` - The forwarding rule RegisterRedirect uses (tested in `signupRemembersPath.test.tsx`).
- `signupRemembersPath.test.tsx` - Creating an account remembers where you were headed (`/login?new=1&redirect`, Google return, old `/register` links forwarded, a token-less claim is not honoured, Complete Profile; unsafe values dropped).
- `ClaimPlayer.tsx` - Claim placeholder player for existing authenticated users (orchestration + the interactive screen)
- `ClaimPlayer.test.tsx` - Claim screen for a no-team invite: on no team it says "Join (org)" and the Player Pool; already on a team it shows that team.
- `ClaimInvitePage.tsx` - /claim-player front door for email invites (onboarding 2.1): the whole invite with Accept and join / This isn't me (InviteLanding), fallback sign-in with the email filled in, profile form with placeholder names, then ClaimPlayer
- `InviteLanding.tsx` + `inviteWords.ts` - The invite email's landing card (Ed 2026-12-23): "invited you to join {team} out of {venue} in {city, state}. It's for {season} in {org}", "Please confirm you are {first} "{nick}" {last}", Accept and join / This isn't me (declines without signing in here).
- `ClaimingPlaceholder.tsx` (+ `.test.tsx`) - "Claiming a placeholder profile" on the claim screen: (?) explaining placeholders, games per league in words, (?) that they come with you; "No games played yet".
- `ClaimInvitePage.test.tsx` - Continue-only sign-in (scanner-safe), used-link fallback, used invite, prefilled names, member goes to claim
- `ClaimStatusScreen.tsx` - The terminal status screens of the claim flow (loading/invalid/expired/claimed/success/rejected/error). Extracted from ClaimPlayer.
- `claimSuccessWords.ts` (+ `.test.ts`) - The success sentence after claiming ("Your 23 games and stats and your lineup spots are yours now"), instead of bookkeeping counts.
- `claimPlayerTypes.ts` - Shared types for the claim flow (ClaimState, InviteDetails, TeamInfo, PlaceholderExtras, MergeStats).
- `ForgotPassword.tsx` - Password recovery
- `ResetPassword.tsx` - Password reset
- `EmailConfirmation.tsx` - `/confirm`: where the sign-in emails' **Sign me in** buttons land (welcome `type=signup`, everyday `type=magiclink`); signs in only on Continue (scanner-safe), then goes to `next` (same site only) or My Teams; a used link offers a new code.
- `EmailConfirmation.test.tsx` - /confirm: no sign-in until Continue; lands on `next` or My Teams; used link → "Email me a new code" keeping the destination; unknown type is refused.
- `LoginCard.tsx` - Login card component
- `InlineEmailSignIn.tsx` - Sign in without leaving the page: email → emailed code in one card, worded as "quick registration" for new people (info button lists the steps); "More sign-in options" returns to `returnPath`. Shared by the team join link (`JoinSignInStep`) and the Player Pool page
- `InlineEmailSignIn.test.tsx` - Tests: the quick-registration wording and its info button steps
- `LogoutButton.tsx` - Logout button
#### Player Pool (`/playerPool/`)
- `types.ts` - Shapes for pools, search results, the public org page and the staff member rows (snake_case mirrors the RPC jsonb)
- `PlayerPoolSettingsCard.tsx` - **U2** LO card on Organization Settings: Open / Closed spelled out in words + switch, share link + invite message + QR via `ShareLinkSection`
- `PoolInviteShare.tsx` - An organization's QR code (its Player Pool invite): the QR first, then a ready-to-send message and the link (`/pool/join/<token>`). Tested in `PoolInviteShare.test.tsx`. Used by the Settings card, the Player Pool page and Invite a Friend.
- `PutOnTeamDialog.tsx` + `PutOnTeamDialog.test.tsx` - "Put on a team" from the Player Pool (onboarding 2.6): pick a team ("6 of 8 players") and add the person; refusals explained.
- `InviteFriendPage.tsx` + `InviteFriendPage.test.tsx` - `/invite` (menu: Invite a Friend, Ed 2026-12-22): every organization the player belongs to, each with its pool invite; none → Find a league.
- `PlayerPoolSettingsCard.test.tsx` - Open/Closed words, switch saves the opposite, link carries the token, non-staff sees nothing
- `FindOrganizationPage.test.tsx` - Most active list before typing (gone once searching); hint until 2 letters; searches the trimmed text; result links to its pool page and says what matched; empty search says so
- `PoolResultCard.tsx` - One organization card on Find a League (name, detail line with the match marked); the whole card links to `/pool/:poolId` and carries the way back; shared by search results and the starting list
- `TopOrganizations.tsx` - Find a League's starting list before anything is typed: up to 10 open organizations, most leagues running first ("3 leagues running" / "No leagues running yet")
- `poolText.test.ts` - Leagues-running words; nights/games in order with all = "Any"; league name with division; operator names
- `PoolPage.tsx` - **U4** `/pool/:poolId` + `/pool/join/:token` (public): organization summary, then sign in on the page (`InlineEmailSignIn`) → short profile if new → "Add me to the pool"; in the pool → answers + change + "Remove me from this list". Link joins send the token (= invited)
- `PoolPage.test.tsx` - Unknown pool; summary + sign-in when signed out; coming-soon leagues; one-tap Add me sends the link token; "Great! You're in" names the LO and its button reads "Just tell them I'm here" until something is picked, then "Send"; Send saves leagues/days/games then messages the LOs; changing answers doesn't message again; in-pool view + leave; no profile → profile form
- `PoolInfoCard.tsx` - Organization name, city, "Run by", leagues (night · game) or "New leagues coming soon", venues. No contact info
- `PoolInterestsForm.tsx` - "What are you interested in?" (right after joining): running leagues to tick, OR Days + Games (each with Any), looking for, note; picks go only into the message to the LO (not stored); button reads "Just tell them I'm here" until something is picked, then "Send"
- `PoolJoinedCard.tsx` - "You're in the ... Player Pool": "Message <LO>" (the chat the "I joined" message went to) and Remove me from this list
- `PoolMemberCard.tsx` - "You're part of ...": what a team player or staff member sees on the organization page (they belong, nothing to join), with the pool QR code and link to bring friends
- `LeavePoolButton.tsx` - "Leave {org}": confirm names the current teams it takes the player off; a captain gets a "talk to your league operator" line instead (only operators assign captains)
- `leaveGate.ts` - **GATED** `showLeaveOption()`: production hides leaving while on a current team (Ed tests first; docs/list/2026-12-29-gated-leave-pool-teams.md). Test: `leaveGate.test.ts`
- `poolText.ts` - Shared words: weekdays (calendar order), nights list ("Any night" when all 7), games + "Any game", league name ("Sunday 9-ball (A)"), looking-for labels, "N leagues running", operator names ("Mike and Ann")
- `poolLabel.ts` - **U5** The one label rule (first match wins): On a team: Team (Night), … → Past player (hidden / asked not to be contacted) → Returning → Invited → Prospect → Previous player. Text only
- `poolLabel.test.ts` - Every label rule from Ed's decisions, incl. on a team beats hidden and every current team listed
- `poolView.ts` - **U5** Filter + sort for the LO screen: past players only with Show hidden, name/nickname search, most recent first (asking counts) or last name A–Z
- `poolView.test.ts` - Show hidden, recency order, last-name order, nickname search, hidden count
- `PlayerPoolPage.tsx` - **U5** `/player-pool/:orgId` (operator): search, sort, Show hidden (count), list of `PoolMemberRow`s. Door: "Open the Player Pool" on the card Invite players card on top (link, message, QR): open while the pool is empty.
- `PlayerPoolPage.test.tsx` - Label + answers + contact links; Show hidden; Hide / Bring back save for the right pool + person; opted-out shows no phone and no Bring back; trimmed note saves; name search
- `PoolMemberRow.tsx` - One person: name (nickname), label in words, last played, tel/mailto links, private note + Save note, Hide / Bring back
- `FindOrganizationPage.tsx` - **U3** `/find` (public): one box searches open pools (org / operator / venue / city / zip) after a 300 ms pause; each result shows city + "Matched ..." and links to `/pool/:poolId`; hint under 2 letters, no-match and error messages- `FindOrganizationPage.test.tsx` - Hint until 2 letters; searches the trimmed text; result links to its pool page and says what matched; empty search says so


#### Onboarding Cascade (`/onboarding/`)
*Player/captain cold-start join-by-link flow. See `docs/plans/2026-05-29-001-feat-onboarding-cascade-plan.md`.*
- `TeamJoinPage.tsx` - **Unit 3.** The public `/join/:token` page. Reads the join view and routes to the right step: invalid-link / already-approved / waiting / inline sign-in / short profile form / Join-or-claim. Sign-in is in-page (passwordless code) and the profile form returns here, so the join intent never leaves the page.
- `PlayerCodeInfoPage.tsx` - `/player-code/:code`: what a phone camera opens from a player's code — "captains scan this from Edit Team". Adds nobody to anything. Test: `PlayerCodeInfoPage.test.tsx`
- `TeamJoinPage.test.tsx` - Routing-state-machine test (7 cases) with hooks + steps mocked.
- `components/JoinSignInStep.tsx` - **Unit 3.** Inline email-code sign-in (reuses `requestEmailCode` + `EmailCodeStep`); invalidates the join view on auth so the page advances. "More options" → `/login?redirect=/join/:token`.
- `components/JoinSubmitStep.tsx` - **Unit 3.** Signed-in member's "ask to join" step. The generic team link carries no identity, so there's **no name-picker** — the joiner just asks to join as himself and the captain makes the match at the gate (see `JoinRequestCard`). Always self-adds (no claimed_member_id); maps guard reasons (full / already_member) to inline copy.
- `components/JoinStatusCard.tsx` - **Unit 3.** Presentational centered status card reused by every join state.
- `components/JoinRequestList.tsx` - **Unit 5.** The approve surface (one component, two scopes): owns the approve mutation + a short lead-in, and renders each request as a `JoinRequestCard`. Mounted in MyTeams (captain) + OperatorDashboard (LO); renders nothing when empty.
- `components/TeamJoinRequestsDialog.tsx` - One team's join requests in a window (Approve / Decline), opened from the My Teams card marker. Not inside Edit Team, which saves the roster as opened.
- `components/TeamSignupStatus.tsx` (+ `.test.tsx`) - **Onboarding 3.1.** Sign-ups on the captain's team card: Asked to join (Review) / Not invited yet (Invite) / Invited (state in words; Resend) / Signed up, with "N of M signed up".
- `teamSignupStatus.ts` (+ `.test.ts`) - `groupTeamSignups` + `inviteStateWords`: the grouping rule behind Sign-ups (account = signed up; live invite = invited; none or cancelled = not invited yet).
- `components/JoinRequestCard.tsx` - **Unit 5; compact 2026-12-28.** One join request, actions on the card (no fold-open): "{name} asked to join {team}", league, "Captain spot still open" chip. No open spot → Add to team / Decline. Open spots → "Has {name} played as one of your placeholders?" (+ "Looks like X (reason)") with Yes, pick who (→ `PlaceholderPickerDialog`) / No, add as new (confirmed: the footgun guard, keyed off the feed flags) / Decline (confirmed). Connecting confirms first (merge / add / make captain copy).
- `components/PlaceholderPickerDialog.tsx` - "Which placeholder is {name}?" pop-up from a join request: loads the team's placeholders only once opened (spinner line), lists only placeholders, best match first ("Best match: same name"), then "similar name", then the captain spot. Tap → the card's confirm.
- `placeholderMatch.ts` + `placeholderMatch.test.ts` - `isSimilarName` (shared full name word, or both initials fit) for the "similar name" hint, and `MATCH_REASON` words for the database's best match.
- `components/JoinRequestList.test.tsx` - Approve-surface flow (8 cases): guided card, inline merge confirm (record vs no-record copy), just-add fallback, decline. Requests/approve/placeholder hooks mocked.
- `components/MyJoinRequestsCard.tsx` (+ `.test.tsx`) - "Waiting for approval: {team}" on the player's My Teams while a captain decides (Ed 2026-12-27): Message the captain (not when the captain is a placeholder), Cancel request; a turned-down one says "Not added this time" with OK.
- `landingTeam.ts` + `landingTeam.test.ts` - **Unit 8.** `defaultOpenTeamId(teamIds)` — pure helper deciding which team accordion to auto-expand on MyTeams (single team → open it so its existing Quick Score card is front-and-center; several → leave collapsed). Reuse, not rebuild: no parallel match hook, no MyMatch.
- `InviteMyTeamButton.tsx` + `InviteMyTeamButton.test.tsx` - **Unit 7.** Captain's "Invite request system" (was "Invite my team", then "Team QR code"): dialog with the numbered invite options (`TeamInviteOptions`), a "How to build your team" InfoButton on the button and in the dialog (`InviteHelpContent`), and a "generate new link" rotate. Mounted per captained team in MyTeams. See `docs/guides/invite-request-system.md`.
- `TeamInviteOptions.tsx` - The captain's invite options as folding rows: Option 1 scan the QR code (open first), Option 2 ready-to-send message, Option 3 just the link. All hand out the team's one /join link. The code is titled "Team: {name}" (`TeamInviteOptions.test.tsx`).
- `joinWording.ts` (+ `.test.ts`) - The join page button label (`ASK_TO_JOIN_LABEL`) and `buildJoinShareMessage` (the captain's invite text), in one place so the text always names the real button.
- `InviteHelpContent.tsx` - "How to build your team": the in-app help in the Invite request system's InfoButton (get the link out, they ask, you add or decline). Long-form: `docs/guides/invite-request-system.md`.
- `OnboardingAttentionCard.tsx` - LO's combined onboarding to-do on `LeagueDetail`: captains-still-needing-their-link + pending join requests in ONE collapsible card. **Loud** (accent border + count badges, expanded) when there's work, **muted** (collapsed, "All players onboarded") when not. Captains list inlined (shows the captain's FULL name via the 20260818000000 RPC change); join requests reuse the shared `JoinRequestList`. Copy-link flashes "Copied!" for ~2s then reverts (always re-clickable). Replaced the separate `OnboardCaptainsList` + inline `JoinRequestList`.
- `OnboardingAttentionCard.test.tsx` - 3 tests: muted "all onboarded" (no badges) when no work; conspicuous count badge + full captain name + always-present join-request surface; Copy link writes `/join/:token` and flashes "Copied!".

#### Profile (`/profile/`)
- `Profile.tsx` - Main profile page
- `MyPlayerCodeCard.tsx` - "My player code" (titled "Player: {name}"): Show / Hide; works only while on screen. Test: `MyPlayerCodeCard.test.tsx`
- `useMyPlayerCode.ts` - Its life: Show opens a fresh code; Hide or leaving the page closes it
- `AddressSection.tsx` - Address form section
- `ContactInfoSection.tsx` - Contact info section
- `PersonalInfoSection.tsx` - Personal info section
- `PrivacySettingsSection.tsx` - Privacy settings
- `SuccessMessage.tsx` - Success feedback
- `types.ts` - Profile type definitions
- `useProfileForm.ts` - Profile form hook
- `validationSchemas.ts` - Profile validation schemas

---

### 🏗️ Features

#### Host (`/host/`)
- `BecomeHost.tsx` - **Become a Host** (`/become-host`) — self-serve purchase (`$1/mo` or `$10/yr`, mock `PaymentCardForm`) that saves the card on file and grants the `host` designation via `useGrantDesignation`, so the member can host game rooms. Reachable from the Profile "Become a Host" CTA. Shows an "already a host" state if held. Self-contained — grants the designation independently of the game room, which reads it separately.

#### League Operator Application (`/leagueOperator/`)
- `BecomeLeagueOperator.tsx` - Entry point; public (sales info only). Its Start Application buttons use `SignInFirstLink` (visitors get a "Sign in first" pop-up, then return here)
- `PricingExampleRow.tsx` - One row of the 16-week pricing example: season cost + "≈ X% of prize pool" with an InfoButton showing the math
- `pricingMath.ts` - Pricing example math for Become a League Operator and the Pricing page ($1/team/week + $10 setup vs. players × $10 a night into the prize pool). Tested in `PricingExampleRow.test.tsx` and `about/Pricing.test.tsx`
- `LeagueOperatorApplication.tsx` - Main application form
- `ChoiceStep.tsx` - Choice step component
- `QuestionStep.tsx` - Question step component
- `VisibilityChoiceCard.tsx` - Visibility choice card ⚠️ **DUPLICATE** (also in `/components/privacy`)
- `applicationReducer.ts` - State reducer + browser-saved progress (`claimSavedApplication` wipes progress that belongs to a different account)
- `questionDefinitions.tsx` - Question config
- `types.ts` - Type definitions
- `useApplicationForm.ts` - Form hook (loads saved progress only for the account that saved it)
- `useApplicationForm.test.tsx` - Saved application progress is per account: a new account starts at step 1 with blank answers

#### Player Registration (`/newPlayer/`)
- `NewPlayerForm.tsx` - Registration form
- `FormField.tsx` - Form field component
- `types.ts` - Type definitions
- `usePlayerForm.ts` - Form hook
- `usePlayerFormSubmission.ts` - Submission hook

#### Info Pages (`/info/`)
- `FormatComparison.tsx` - Format comparison
- `EightManFormatDetails.tsx` - 8-man format details
- `FiveManFormatDetails.tsx` - 5-man format details

#### Handicap Calculator (`/handicapCalculator/`) — **dev/staging only**

Standalone explainer at `/tools/calc`. Estimates Fargo-style team handicap for a 5v5 / 25-game match. Entry point is a small "LMS Calc" link at the bottom of the Profile page (dev/staging only). Self-contained — to remove the feature entirely: delete the `/handicapCalculator/` folder and remove the marked blocks (grep for `Handicap Calculator`) in `navigation/NavRoutes.tsx` and `profile/Profile.tsx`.

- `HandicapCalculator.tsx` - The page: 10 rating inputs + result card
- `fargoHandicap.ts` - Educational handicap-spot approximation (gap / 65, capped)
- `index.ts` - Public surface (the page only; the gate is the shared `@/components/NonProdGate`)

#### Official Rulebook Reader (`/rules/`)

Public feature at `/rules`. Reads the cleaned CSI rulebook from `/src/officalBCARulebook/cleaned/` and renders it as a searchable, mobile-first document. Rule detail lives at `/rules/:game/:ruleId`.

- `RulesPage.tsx` - `/rules` landing: filter chips, search, TOC / All-games accordion
- `RuleDetailPage.tsx` - `/rules/:game/:ruleId`: full rule text, drawer, Copy-link, attribution
- `RuleView.tsx` - Pure rule renderer (heading + body paragraphs)
- `GameTOC.tsx` - Ordered rule list inside a single-game view
- `AllGamesAccordion.tsx` - Cover-to-cover reader (every game as collapsible section)
- `RuleCard.tsx` - One clickable rule row in the TOC
- `SearchInput.tsx` - Sticky debounced search with "/" keyboard shortcut
- `SearchResults.tsx` - Results list + zero-results state (Clear filter / Clear search)
- `SearchSnippet.tsx` - Snippet extraction + <mark> highlighting
- `searchSnippetHelpers.tsx` - Pure window/truncate/highlight helpers behind `SearchSnippet` (`renderHighlightedSnippet`, `truncateOnWordBoundary`).
- `Attribution.tsx` - R11 footer linking to CSI's hosted PDF
- `CopyLinkButton.tsx` - One-tap clipboard share with sonner toast. Optional `url` / `ariaLabel` props (default: current page URL, rule-page label) — the Game Room InviteSheet reuses it for the join link
- `RulesSkeleton.tsx` - Suspense fallback matching the page layout
- `RulesErrorBoundary.tsx` - Branded error boundary for data-load failures
- `useRulebook.ts` - Typed loader singleton (merges cleaned game modules)
- `useRulebookSearch.ts` - In-memory substring search (hook + pure function)
- `resolveRuleId.ts` - O(1) deep-link resolver
- `useRulesEvents.ts` - Fire-and-forget usage events (page_open / search / deep_link / house_filter / differences_only / house_rule_opened / scope_changed)
- `rulebook.types.ts` - Shared types: `Rule`, `Game`, `Rulebook`, `RulebookIndex`

#### League House Rules (part of `/rules/`)

LO-authored rules layered on top of the CSI rulebook. Org-wide rules cascade into every league unless the league opts out. Reader interleaves matching house rules beneath their CSI counterparts.

- `HouseRuleDetailPage.tsx` - `/rules/house/:scope/:scopeId/:ruleId`: full rule + scope attribution + CSI backlink
- `HouseRuleCard.tsx` - Clickable house-rule row with scope badge
- `HouseRuleForm.tsx` - Shared add/edit form: effect-type radios, CSI picker, CSI preview with per-snippet "+ Add", dirty-state reporting
- `HouseRulesList.tsx` - Reusable list with inline Add/Edit and delete-with-Undo (preserves `id`)
- `HouseRulesScopePicker.tsx` - Sheet for picking which league's rules to overlay on the reader
- `CsiRulePicker.tsx` - shadcn Command palette over the in-bundle rulebook
- `CsiSuggestions.tsx` - Live "similar official rules?" panel under the title input
- `LeagueHouseRulesSection.tsx` - League-scoped list + "Use official CSI rulebook only" opt-out toggle for LeagueSettings
- `useHouseRules.ts` - Loader hooks: by memberships, by single id, and cascade-aware for a single scope
- `useMyMemberships.ts` - Derives player + staff org/league memberships for scope defaulting
- `useActiveLeague.ts` - Per-device active-league state with localStorage + sign-out clear
- `searchHouseRules.ts` - Pure substring search across house-rule title + body
- `groupHouseRules.ts` - Interleave helper: pairs house rules to their CSI counterparts + pulls out standalones
- `house-rules.types.ts` - Shared types: `HouseRule`, `HouseRuleScope`, `ScopeSelection`, memberships, etc.

---

### 🧩 Components

#### UI Library (`/components/ui/`)

> **CRITICAL**: Always use these shadcn/ui components for ALL UI elements

| Component | Use For |
|-----------|---------|
| `button.tsx` | **ALL buttons** (never use `<button>`). Built-in double-tap lock: a second tap on the same button within `DOUBLE_TAP_WINDOW_MS` is ignored (steppers opt out with `allowRapidClicks`); an async `onClick` also locks until it settles. Tests: `__tests__/button.loading.test.tsx`, `__tests__/button.doubleTap.test.tsx` |
| `input.tsx` | **ALL text inputs** (never use `<input>`) |
| `label.tsx` | **ALL form labels** (never use `<label>`) |
| `sonner.tsx` | The Toaster (mounted once in App): messages stay 10 seconds and list without overlapping. Send toasts with `toast` from `@/lib/toast`. Test: `sonner.test.tsx` |
| `select.tsx` | **ALL dropdowns** (never use `<select>`) |
| `card.tsx` | Card containers |
| `dialog.tsx` | Modal dialogs |
| `tabs.tsx` | Tab navigation |
| `calendar.tsx` | **ALL date inputs** (never use `<input type="date">`). `allowedWeekdays` greys out all but chosen nights, `disabledDates` greys out specific dates (Change Start Date: only the league's night, never a week off) |
| `calendar.test.tsx` | Tests the `allowedWeekdays` option (only the allowed night can be picked) |
| `badge.tsx` | Status badges |
| `accordion.tsx` | Accordion/collapsible |
| `switch.tsx` | Toggle switches |
| `command.tsx` | Command palette |
| `popover.tsx` | Popover containers |
| `dropdown-menu.tsx` | Dropdown menus |
| `textarea.tsx` | Multiline text input |
| `capitalize-input.tsx` | Auto-capitalize input |
| `password-input.tsx` | Password input with toggle |
| `filter-chip.tsx` | **ALL filter chip buttons** — extracted from MemberSearchCombobox |
| `sheet.tsx` | Side-anchored drawer (shadcn Sheet, built on Radix Dialog); sides `left` / `right` / `bottom` (bottom = phone-thumb sheet, used by the Game Room InviteSheet) |

#### Shared UI Components (`/components/shared/`)
- `EmptyState.tsx` - Empty state component
- `LoadingState.tsx` - Loading state component
- `Modal.tsx` - Base modal component
- `index.ts` - Exports

#### Layout Components (`/components/layout/`) — **Navigation IA overhaul (PR #124)**

Shared chrome that wraps all authenticated routes. `MemberLayout` is mounted by `NavRoutes.tsx` as a parent route; child routes render into its `<Outlet/>`.

- `MemberLayout.tsx` - Persistent layout shell. Sidebar + tab bar for **signed-in members only** (kept while the session is still loading); signed-out visitors on public pages get full width, no menu. Desktop: left sidebar (`<AppSidebar>`). Mobile: bottom tab bar (`<BottomTabBar>`). Also hosts global features previously on the Dashboard (e.g., pending-invites modal). Pages still own their own `<PageHeader>`.
- `MemberLayout.test.tsx` - Sidebar + tab bar shown signed in, hidden signed out, kept while the session loads.
- `AppSidebar.tsx` - Desktop persistent sidebar shell (`lg+`). Renders the shared `NavIdentityHeader` + `MemberNavSections`, so it shows exactly what the drawer shows. Mounted for signed-in members only (MemberLayout).
- `navEntries.ts` - **The ONE list of signed-in menu entries** (id, label, path, group, optional `show` gate) both menus read, plus `splitNavEntries(favoriteIds)` → core (My Teams, Messages) / Favorites / Extras / Info. Add a page to the menu here, once.
- `navHelpers.ts` - Pure helpers shared by both menus: `pickVisibleOrgs`, `resolveJoinRequestsTo`, `computeInitials`, `displayNameOf`, `OPERATOR_ORG_CAP`.
- `MemberNavSections.tsx` - Body of the signed-in menu (sidebar + drawer): My Teams + Messages → My Match → Favorites (only once starred) → Extras fold → Info fold ("Info (New)" when What's New is unseen) → Operator.
- `MemberNavSections.test.tsx` - Tests for group order, folds (closed at start, one open at a time, closed again after navigating), Info "(New)", doorbells in the core block, Favorites hidden while empty, starring/un-starring, `splitNavEntries`.
- `StarredNavRow.tsx` - A menu row with an always-visible star (own 44px button, outside the link + SheetClose); filled = favorite, outline = not; "Add/Remove … from favorites" label.
- `CoreNavSection.tsx` - Fixed top block under the name row: My Teams, Messages, then the automatic Join requests (N) / Season Re-Up doorbells. No heading.
- `FavoritesSection.tsx` - The player's starred entries; renders nothing until there's at least one.
- `NavFold.tsx` - `NavFolds` (one shadcn Accordion: one fold open at a time, both closed again on every page change) + `NavFold` (one group: heading button + rows). Defaults closed; nothing saved.
- `NavRow.tsx` - One menu link row with active highlight (shared by both menus), optional `trailing` control (the star) + `MaybeSheetClose` (drawer taps close the drawer).
- `NavIdentityHeader.tsx` - Menu top: theme-swapped logo + signed-in avatar/name row to /profile. Shared by both menus.
- `NavSectionHeading.tsx` - Small uppercase heading for the menu's fixed sections (Favorites, Operator).
- `OperatorSection.tsx` - Operator block of the menu: the operator's orgs as a list, one row per org named after it, linking to its dashboard (owned first, capped at 4).
- `BecomeOperatorSection.tsx` - The Operator spot for non-operators: one "Become a League Operator" row. Swaps with `OperatorSection` in `MemberNavSections`.
- `useNavLabel.ts` - Adds live markers to entry labels ("Messages (4)", "What's New (New)") and exposes `hasUnseenWhatsNew` for the Info heading.
- `AppSidebar.test.tsx` - Tests that the sidebar wires in the My Match panel (chips + matchup, chip switching, hidden-when-empty).
- `MyMatchPanel.tsx` - **✅ Shared My Match panel** used by BOTH the drawer and the desktop sidebar (so they can't drift). Live/Makeup filter chips (icons on phones, text on `sm+`); Live opens on its own, makeup-only stays closed until tapped; a 0-count chip dimmed/disabled; revealed list under a small heading; rows lead with date + matchup that wraps instead of truncating. `inSheet` wraps rows in `SheetClose` for the drawer.
- `BottomTabBar.tsx` - Mobile fixed bottom tab bar (My Teams / My Match / Messages / Profile, + Manage for operators). Auth-aware like the sidebar. Generic tabs render via a local `TabLink`; the My Match slot renders `<MyMatchTab>`.
- `MyMatchTab.tsx` - **✅ My Match tab (Unit 3)** — state-driven bottom-nav tab consuming `useMyMatchSurfaces`. Links to the player's current match (Tiers 1–3, accent live dot on Tier 1); dims + toasts as a non-navigating button on Tier 4 / error; neutral silent no-op while hydrating.
- `MyMatchTab.test.tsx` - Tests for the My Match tab's five postures (live/today/makeup Link, Tier-4 toast, hydrating no-op, error toast).
- `AppDrawer.tsx` - Phone hamburger drawer: the shared `NavIdentityHeader` + `MemberNavSections` with `inSheet` (taps close it). Members only — PageHeader hides the hamburger when signed out.
- `AppDrawer.test.tsx` - Tests for the drawer: core rows + folds, operator rows (org names link to dashboards, Reports under its org only when pending, closes on tapping the current dashboard), doorbells, My Match chips, signed-out guard.
- `OperatorOrgRow.tsx` - One org's rows in the Operator menu block, through `NavRow` (closes the drawer, highlights the current page): the **org name** links to its dashboard (one org or several); **Reports (N)** indented under it only while reports are pending. Owns `usePendingReportsCount(orgId)`.

#### Form Components (`/components/forms/`)

Reusable wizard/form step components

- `WizardProgress.tsx` - Progress indicator
- `ChoiceStep.tsx` - Choice selection step
- `SimpleRadioChoice.tsx` - Simple radio choice
- `QuestionStep.tsx` - Question step
- `DateField.tsx` - Date input field
- `DualDateStep.tsx` - Dual date selection

#### Schedule Components (`/components/schedule/`)
- `MatchCard.tsx` - Match display card ⚠️ **DUPLICATE** (also in `/components`)
- `WeekCard.tsx` - Week display card
- `EmptyScheduleState.tsx` - Empty state
- `ScheduleErrorState.tsx` - Error state
- `ScheduleLoadingState.tsx` - Loading state
- `TeamSelect.tsx` - Team dropdown for the week editor; offers the season's real bye team (`byeTeamId`) as "BYE" because its team list is active-only. Test: `TeamSelect.test.tsx`
- `TeamSelect.test.tsx` - A bye side shows "BYE"; a playoff TBD (no team) shows the placeholder, not "BYE"

#### Season Components (`/components/season/`)
- `ConflictBadge.tsx` - Schedule conflict badge
- `ScheduleReview.tsx` - Schedule review component
- `ScheduleReviewTable.tsx` - Schedule review table
- `ScheduleWeekRow.tsx` - Schedule week row

#### Lineup Management (`/components/lineup/`)
- `LineupActions.tsx` - Action buttons
- `LineupSelector.tsx` - Player selector
- `MatchInfoCard.tsx` - Match info display
- `PlayerRoster.tsx` - Player roster
- `TestModeToggle.tsx` - Test mode toggle
- `DuplicateNicknameWarning.tsx` - Inline warning when two roster players share a nickname (impacts scoring identification).
- `FargoStartPointsCard.tsx` - Card surface for the Fargo start-points negotiation (per-team, captain-confirmable).
- `HandicapCell.tsx` - Compact cell rendering a player's handicap + chart-derived bonus.
- `HandicapSummary.tsx` - Per-team handicap-summary block (totals, bonus distribution).
- `OpponentSubstituteModal.tsx` - Modal opened when the opposing team wants to substitute a player; supports accept/reject flow.
- `PlayerSelectionRow.tsx` - One row in the player picker grid (selectable, shows handicap + warnings).
- `PrepStatusBanner.tsx` - Banner reflecting `prep_match` RPC status (ready / blocked / waiting on opponent).
- `SubResolutionBanner.tsx` - Banner shown while a substitute resolution is pending captain confirmation.
- `SubstituteInfo.tsx` - Inline info chip showing why a slot is a substitute (no roster spot, missed practice, etc.).
- `ByeWeekNotice.tsx` - Shown on the lineup page in place of the lineup builder when the match contains the BYE team. "You have a bye this week — nothing to do" + Back to Schedule; icon+text (no color-only). Prevents the bye-side player from building a lineup against the roster-less bye.

#### Scoring Components (`/components/scoring/`)
- `UnifiedScoreboard.tsx` - **Single live-match scoreboard for all configs** (replaces former ThreeVThree / FiveVFive / TenSeven). Reads match-row source-of-truth, schema-derived display hints, calculator-driven per-player points column, R22 Fargo start-points display.
- `TiebreakerScoreboard.tsx` - Tiebreaker score panel; finishes at the tiebreak record's games-needed (never a hardcoded 2); team-name labels per R18
- `MatchEndVerification.tsx` - End-of-match dual-team verify-and-confirm flow (mode-aware internally)
- `MatchEndVerification.test.tsx` - Verify Scores button shows only to the two teams playing (hidden when `onVerify` is left out)
- `GamesList.tsx` - Games list. Column ordering (`displayMode` + `onToggleDisplayMode`) is now a **controlled prop** lifted to ScoreMatch (via `useGameDisplayMode`) so the in-list header bar and the settings gear stay in sync; the header bar still toggles it on click.
- `ScoringSettingsMenu.tsx` - **Scoring participation modes / Unit D.** Gear-icon `Popover` in the scoring header (replaced the cramped inline Auto-Confirm checkbox). Houses Auto-Confirm, I'm-Not-Scoring, and the Break/Rack ⇄ Home/Away game-order toggle, each with an `InfoButton`. Presentational only — state/persistence live in the hooks behind its props.
- `GameButtonRow.tsx` - One game as one line (number, left player, middle slot, right player) — the league games-list row, shared: the room race draws its games with it. `leftIsBreaker` picks Break/Rack vs Home/Away layout; the breaker always wears the "B" badge. Middle slot is opt-in: `onConfirmClick` (pending), `onVacateClick`, else "vs"; `disabled` for spectators. `GAME_ROW_GRID` fixes the number (1.25rem, right-aligned) + middle (3.5rem, buttons natural width) column widths so the player buttons line up on every row
- `ScoringDialog.tsx` - Game winner selection with B&R and Golden Break (extracted from ScoreMatch). `hideExtras` (room race) hides every extra + the per-side inputs, leaving just "Confirm who won this game."
- `__tests__/ScoringDialog.hideExtras.test.tsx` - `hideExtras` hides all extras for breaker + non-breaker wins with Save enabled; without it every extra and the counter still render (league scoring unchanged)
- `__tests__/ScoringDialog.doubleTap.test.tsx` - Save Game saves once and stays disabled while the returned save is pending
- `__tests__/ConfirmationDialog.doubleTap.test.tsx` - Confirm / Deny send once and lock each other while a returned save is pending; a caller that returns nothing still closes at once
- `ConfirmationDialog.tsx` - Opponent score confirmation and vacate requests (extracted from ScoreMatch). Has a neutral **Cancel** dismiss (also the X / Escape) that neither confirms nor denies — "not sure / didn't witness"; the caller suppresses re-prompting that game for the session. Outside-click stays prevented so a stray backdrop tap can't dismiss. Confirm and Deny lock each other while a returned save is pending (double-tap guard).
- `ConfirmationModal.tsx` - Modal variant of the confirmation dialog (used in different layouts).
- `EditGameDialog.tsx` - Vacate winner request dialog (extracted from ScoreMatch)
- `LineupChangeModal.tsx` - In-scoring lineup substitution modal (captain-driven mid-match swap).
- `LineupChangeRequestModal.tsx` - Opposing-team lineup-change request modal (must be accepted by the other captain).
- `ManualTiebreakerDialog.tsx` - Manual tiebreaker entry dialog for cases where the auto-tiebreaker can't determine a winner.
- `VacateModal.tsx` - Vacate-game confirmation modal (clears a recorded result, used when a game was entered wrong).
- `DissentFlag.tsx` - **Many-eyes Layer-2 / Unit 5 (restructured 2026-05-26 per Ed's design).** Inline notice (shadcn `Alert` `warning` variant — visual style pending Ed's manual test review) shown when a confirmation row's snapshot differs from current `match_games`. Title: "Game N — Conflict!"; body shows the recorded result (winner/extras/points), then "N agree" + "X disagree" lines, then a verify-and-vacate CTA. Live-trigger note: no code path in Phase 2 produces a divergent confirmation row — the flag is plumbing for Phase 3's tap-to-peek + record-different mode. Copy in constants at top for iteration.
- `DisputeBanner.tsx` - **Many-eyes Layer-2 / Amendment F.** Persistent dispute banner (shadcn `Alert` `destructive` variant) shown to EVERY device when one or more games are in the auto-cleared "two initiators disagreed" state. Renders nothing when there are no disputes (no residual chrome). Each disputed game row is inert text (Amendment F alone) or a tappable button (when Amendment G's `onDisputeClick` is wired to open the detail modal). Copy in constants at top for iteration.
- `DisputeDetailModal.tsx` - **Many-eyes Layer-2 / Amendment G.** Shadcn `Dialog` opened from the dispute-banner row click. Shows the conflicting initiator entries side-by-side with confirmer name + side + winner + extras + points. Informational only — close via X/ESC/outside-click; re-scoring goes through the normal player-tap flow in the games list (per the brainstorm's "Re-score should just be a re-score, nothing special"). Copy in constants at top.
- `PeekConfirmDialog.tsx` - **Many-eyes Layer-2 / Unit 6.** Shadcn `Dialog` opened when a viewer taps a fully-confirmed game row in `GamesList`. Shows the recorded result (winner + achievements + points) + Confirm button (adds my vouch as an extra witness via `confirmOpponentScore`, which Amendment I's 3-step check gates safely). Confirm button hides + "already vouched" note shown when the viewer's `is_initiator=false` row is already in the log. Close paths: shadcn X icon / ESC / outside-click (no redundant footer button).
- `TableNumberBar.tsx` - Compact bar showing the venue table number assigned to this match.
- `AdaptiveCounter.tsx` - Tap-target counter optimized for thumb input on mobile scoring.
- `scoreboardColors.ts` - Single source of truth for team + scored-game colors (home: blue, away: orange) — THEME TOKENS from `index.css` with light + dark values; text on a team panel uses the panel's own text token, never `text-foreground`
- `__tests__/UnifiedScoreboard.test.tsx` - Unit tests for the unified scoreboard (preset paths).
- `__tests__/UnifiedScoreboard.offPreset.test.tsx` - Tests covering off-preset combos (different lineup / scoring calculator combos).
- `__tests__/TiebreakerScoreboard.test.tsx` - Tests for the tiebreaker panel, incl. "needs 3 does not finish at 2" and the single-race label.
- `__tests__/AdaptiveCounter.test.tsx` - Tests for the adaptive counter component.

#### Messaging Components (`/components/messages/`)
- `MessageView.tsx` - Main message view — orchestrates header, message list (via `MessageList`), composer / read-only banner, leave + block dialogs.
- `MessageInput.tsx` - Message input — composer. Clears on send-attempt regardless of outcome; failure rendering lives in the conversation thread via `MessageList`, not here.
- `MessageBubble.tsx` - Message bubble — three variants: default user-to-user, Unit 7 centered/italic system-message, Unit 8 destructive failed-send (used inline in `MessageList` for failed outgoing entries).
- `messageview/MessageList.tsx` - Scrollable message list extracted from `MessageView`. Owns the `Message` interface (exported), loading + empty states, auto-scroll, the system-message branch (`is_system → MessageBubble isSystem`), AND the Unit 8 inline-failed-send rendering: optimistic outgoing entries (pending + failed) render after the confirmed list with the appropriate `MessageBubble` variant per status.
- `messageview/useOutgoingMessages.ts` - Local-state hook for optimistic outgoing messages (Unit 8 inline pattern). Tracks `{ clientId, content, status: 'sending' | 'failed', errorMessage?, createdAt }` entries; exposes `addPending` / `markPending` / `markFailed` / `remove`. Used by `MessageView` to thread an optimistic bubble into `MessageList` and convert it to a retryable failed bubble when the mutation rejects.
- `ConversationList.tsx` - Conversation list
- `pinFirst.ts` - Moves pinned conversations (pending join requests) to the top, keeping order.
- `__tests__/ConversationList.joinRequest.test.tsx` - A chat with a pending requester is pinned to the top and labelled "Join request"; nothing pending = normal order.
- `ConversationHeader.tsx` - Conversation header
- `MessagesEmptyState.tsx` - Empty state
- `NewMessageModal.tsx` - New message modal
- `AnnouncementModal.tsx` - Announcement modal
- `MessageSettingsModal.tsx` - Settings modal
- `BlockedUsersModal.tsx` - Blocked users modal
- `UserListItem.tsx` - User list item
- `CreateTeamChatPrompt.tsx` - **Phase 1 / Unit 5** — banner shown to captains whose teams are missing an auto-managed team chat (e.g., team created before the trigger landed); offers one-tap creation via `useCaptainTeamsMissingChat`.
- `ReadOnlyBanner.tsx` - **Phase 1 / Unit 6** — banner rendered at the top of a conversation when the viewer is a past member or non-staff in an announcement chat. Replaces the composer with a read-only explanation.
- `__tests__/ConversationList.profanity.test.tsx` - RTL test ensuring the conversation list applies the profanity filter to preview snippets per the viewer's `profanity_filter_enabled`.
- `__tests__/NewMessageModal.blocked.test.tsx` - Regression test: blocked members are hidden from the New Message list, and the member list loads once (the old fresh-array dependency re-fetched it endlessly).
- `__tests__/CreateTeamChatPrompt.test.tsx` - RTL test for the create-team-chat banner (visibility predicate, click → mutation, post-success dismissal).
- `__tests__/MessageBubble.system-message.test.tsx` - RTL test for the centered/italic system-message variant of `MessageBubble`.
- `__tests__/ReadOnlyBanner.test.tsx` - RTL test for the Unit 6 read-only banner (announcement-non-staff + past-member triggers).
- `messageview/__tests__/MessageList.outgoing.test.tsx` - RTL test exercising the inline failed-send rendering inside `MessageList` (Unit 8).
- `messageview/__tests__/useOutgoingMessages.test.ts` - Unit test for the optimistic-outgoing-messages state hook (Unit 8).

###### Announcement composer (`/components/messages/announcements/`)
Subtree behind the **announcement modal** — operator/captain-only broadcast composer.
- `AnnouncementTextInput.tsx` - Text input with length counter for the announcement body.
- `TargetSelector.tsx` - Picker for which scope(s) the announcement targets (league / season / team / org).
- `SelectedTargetChips.tsx` - Chip strip showing the currently-selected targets with remove buttons.
- `useAnnouncementTargets.ts` - Hook that loads the targetable scopes for the current sender + maintains the selection state.

###### New-message composer (`/components/messages/newmessage/`)
Subtree behind the **new direct/group message modal**.
- `UserSearchInput.tsx` - Debounced user-search input — drives the member picker.
- `MemberList.tsx` - Selectable list of matched members; supports single (direct) or multi (group) selection.
- `GroupNameInput.tsx` - Group-name input shown when ≥2 members are selected (creates a named group chat).
- `useFilteredMembers.ts` - Hook that filters the member pool by the search query + excludes already-selected members.

###### Message settings panel (`/components/messages/settings/`)
Subtree behind the **message settings modal** — per-user messaging preferences.
- `ProfanityFilterSection.tsx` - Toggle for the per-viewer profanity filter (forced ON for known minors per `useProfanityFilter`).
- `PrivacySafetyActions.tsx` - Block-user / unblock-user actions and link to the blocked-users modal.
- `StatusAlert.tsx` - Inline alert banner showing the result of the most recent setting change.

#### Onboarding Components (`/components/onboarding/`)
- `ProfanityOnboardingModal.tsx` - **Messaging Phase 1 / Unit 9** — shadcn `Dialog` shown once, the first time a member opens the Messages page (gated by a NULL `members.profanity_onboarding_completed_at`). One-time, defaulted-ON framing: copy explains the filter is on by default and changeable in Settings, then asks if they'd like to turn it off. Two buttons ("Turn filter off" → enabled=false, "Keep filter on" → enabled=true); dismissing (Escape / backdrop / X) is treated as "keep on" (enabled=true). Every exit path writes `completed=now()` so it never reappears. Calls `useMarkProfanityOnboardingComplete`; `onResolved` fires only on a successful write (a rejected mutation leaves the modal open for retry).
- `__tests__/ProfanityOnboardingModal.test.tsx` - **Messaging Phase 1 / Unit 9** — RTL test: copy + two buttons render, "Keep filter on" persists `filterEnabled=true`, "Turn filter off" persists `false`, Escape defaults to `true`, `onResolved` fires once per success, rejected mutation does NOT resolve (retry works), choice-then-dismiss only resolves once. 7 cases.

#### Operator Components (`/components/operator/`)
- `ActiveLeagues.tsx` - Active leagues overview (uses LeagueStatusCard)
- `AuthorizeNewPlayersCard.tsx` - Org-level toggle: whether new player applications need LO approval before joining.
- `BlackoutDatesCard.tsx` - Org-level blackout dates editor (holidays, no-play dates inherited by season scheduling).
- `ContactInfoCard.tsx` - Organization contact info editor (email/phone with visibility)
- `ContentModerationCard.tsx` - Org-level content-moderation settings card (wraps `ContentModerationSection` in preferences/).
- `DashboardCard.tsx` - Dashboard card wrapper
- `DuesRosterList.tsx` - Renders the per-player rows of the league **Dues Roster** (`LeagueDuesPage`). Each row is a `PlayerNameLink` (mark dues paid inline via its popover) + a dues-status pill shown as **icon + text label** (`Paid 2026` / `Expired 2024` / `Never Paid`) — never color alone, semantic tokens for dark mode.
- `FinancesCard.tsx` - **Finances** card on the league page (on `SectionCard`; two slim icon-left buttons mirroring the Scoring card): **Dues** → `/league/:id/dues` (annual membership dues roster) and **Payout Calculator** → `/league/:id/finances`. Replaced the former single "Open Finances" `DashboardCard`.
- `MatchupsCard.tsx` - The **Matchups** part of a league (header-only `SectionCard`). Subtitle "Set" / "Not set yet" / "Create a season first"; button launches the create-league wizard's matchups stage (the only place matchups are set/edited today).
- `LmsEnteredCheckbox.tsx` - The "Entered / Not entered" checkbox an operator ticks after hand-entering a match into CSI/FargoRate LMS. Rendered in BOTH places that job happens — the manual-scoring match picker (the at-a-glance backlog) and the printable LMS results sheet (tick it and hit Next, no trip back). State is shared league-wide, so two operators can't double-enter. Reads done/not-done by word as well as by the box (colorblind-safe), and flips instantly while the write is in flight. Tested in `__tests__/LmsEnteredCheckbox.test.tsx` (6 cases).
- `SectionCard.tsx` - **Shared league-detail section shell** (built on shadcn Card). `SectionCard` (title + subtitle + right-aligned actions, optional `collapsible`/`defaultOpen`, trimmed padding) + `SectionCardLoading` / `SectionCardEmpty`. Teams / Schedule / Season / Stats all use it so the cards look + behave identically.
- `SeasonCard.tsx` - The **Season** part of a league (was `LeagueOverviewCard`). Collapsed: "Season · *name* · *status*"; expand for dates/format/team+week counts + **Next holiday** (blackout weeks are a season concept; moved here from the Schedule card). Actions: Manage Season + Delete Season (incomplete only), or Create Season when none exists. Setup-flow buttons (Create Schedule / Add Teams / Set Matchups) + the old inline-styled wizard button were dropped — setup is driven by the Status card's Next Steps + the ActionCard. Grouped with Teams + Schedule on the league page.
- `LeagueProgressBar.tsx` - League progress bar component (used by LeagueStatusCard)
- `LeagueStatusCard.tsx` - **UNIFIED league status component** - Single source of truth for league/season status, progress, and next actions (used on both Dashboard and League Detail pages). Setup progress + Next Steps render only during setup; activation counted as the 5th stage so the bar and checklist agree (no "100% while a step is open"); current step highlighted "← do this next".
- `leagueSetupProgress.ts` - Pure five-stage setup-progress derivation (season/schedule/teams/matchups/activate) extracted from LeagueStatusCard for unit testing — `deriveSetupProgress(state)` → `{ stepsDone, firstIncompleteIndex, percent, allComplete }`.
- `leagueSetupProgress.test.ts` - 5 tests: 0% / 20% / 80%-not-activated / 100%-activated, and first-gap-is-current for out-of-order data.
- `OrganizationBasicInfoCard.tsx` - Organization name and mailing address editor
- `OrganizationPreferencesCard.tsx` - Organization-level preferences editor (handicap, format, rules defaults)
- `OrganizationStaffCard.tsx` - Staff roster editor: add (Player Picker field, Player Pool / All players) or remove league operators within the org. Test: `OrganizationStaffCard.test.tsx`
- `PaymentMethodCard.tsx` - Payment method card (Stripe integration placeholder)
- `PendingInvitesList.tsx` - Pending placeholder-player invites list (operator view of invites waiting on acceptance).
- `PlayoffsCard.tsx` - Playoffs entry-point card on the league page (on `SectionCard`, collapsed). Subtitle = status (Bracket created / Ready to set up / No playoff week scheduled / Create a season first); expand for template + playoff-week + regular-season/match status. Action: Setup Playoffs (solid) / View Bracket (outline) → playoff config page.
- `PreferencesCard.tsx` - **Unified preferences card** — composes the five section components from `preferences/`. Used for both org-level and league-level preferences editing.
- `QuickStats.tsx` - Quick statistics (legacy; see also `QuickStatsCard.tsx`).
- `QuickStatsCard.tsx` - Dashboard quick-stats card (active leagues, active seasons, member count).
- `ScheduleCard.tsx` - The **Schedule** part of a league (on `SectionCard`, collapsed). Subtitle "N/M weeks played"; expand for Upcoming Weeks. Actions: Create Schedule / View Schedule. (Score a Match moved to the Stats card; Started/Playoffs summary + Next Holiday dropped — Next Holiday lives on the Season card now.)
- `SeasonStatusCard.tsx` - Season status
- `SeasonsCard.tsx` - Seasons list card
- `StatsCard.tsx` - **Scoring** card on the league page (on `SectionCard`; title "Scoring"). Two slim icon-left buttons: **Standings** (team + player stats) and **Score a Match** (the manual score / verify / edit workflow, production-visible). Replaced the old read-only "Match Data" debug viewer link (the `MatchDataViewer` page/route still exist for dev, just unlinked here).
- `TableBadgePopover.tsx` - Popover badge showing per-venue table configuration summary (count, table numbers).
- `TableConfigureModal.tsx` - Modal for editing a venue's table configuration (count, numbers, types).
- `TeamsCard.tsx` - The **Teams** part of a league (on `SectionCard`, collapsed). Subtitle "N teams"; expand for the roster table (captain + venue, click a row for contact details). Action: Manage Teams.
- `VenueCard.tsx` - Venue card
- `VenueCreationModal.tsx` - Venue creation modal
- `VenueTableInputs.tsx` - Reusable table-config inputs (used by venue creation/edit flows).
- `VenueTableSummaryCard.tsx` - Read-only table-config summary card for a venue.

##### Preferences Sections (`/components/operator/preferences/`)

Reusable section components composed by `PreferencesCard.tsx`. Same components drive both organization-level and league-level preference editing.

- `HandicapSettingsSection.tsx` - Handicap type + downstream modular axes (rating, scoring calculator, threshold strategy).
- `RosterSettingsSection.tsx` - Lineup size, roster max, sub rules.
- `MatchRulesSection.tsx` - Match-level rules (games-to-win, race lengths, tiebreaker behavior).
- `PlayerAuthorizationSection.tsx` - Toggle for whether new player applications require LO approval.
- `ContentModerationSection.tsx` - Profanity filter + content-moderation defaults (drives the messaging Phase 1 profanity onboarding flow).
- `index.ts` - Barrel exports for the five sections.

#### Playoff Components (`/components/playoff/`)
- `ParticipationSettingsCard.tsx` - Playoff participation/qualification settings with collapsible edit controls
- `PlayoffWeeksCard.tsx` - Playoff weeks selector with add weeks modal and payment method options
- `WildcardSettingsCard.tsx` - Wildcard spots configuration for random selection from non-qualifying teams
- `ExampleTeamCountCard.tsx` - Card showing example bracket sizes given the current team count + qualification rules.
- `PlayoffBracketCard.tsx` - Renders the playoff bracket (single/double elimination layouts).
- `PlayoffBracketPreviewCard.tsx` - Read-only preview of the bracket pre-finalization (used in the setup flow).
- `PlayoffMatchRulesCard.tsx` - Playoff-specific match-rule overrides (race lengths, tiebreakers).
- `PlayoffMatchupCard.tsx` - Single-matchup card within the bracket display.
- `PlayoffSeedingCard.tsx` - Seed-order editor (drag-to-reorder or manual entry).
- `PlayoffSettingsCard.tsx` - Top-level playoff settings card (format, weeks, payment, etc.).
- `PlayoffStandingsTable.tsx` - Standings projected into playoff seeding context.
- `PlayoffTemplateSelector.tsx` - Picks a bracket template (4-team / 6-team / 8-team / etc.).

#### Match Components (`/components/match/`)
- `MatchPhaseGuard.tsx` - Server-state route guard. Reads `matches.status` via `useMatchPhase`, dispatches lineup vs scoring vs recovery rendering, holds the compound `key={matchId:recoveryEpoch}` that drives in-place subtree remounts on Hard Reset.
- `MatchTransitionRecovery.tsx` - Unified recovery surface for the lineup → scoring transition. Reason-aware copy (connection / match_not_found / auth_expired / server_error / unknown_status), two-level Try Again (soft refetch first, Hard Reset only after soft fails — with confirmation dialog).
- `matchRecoveryCopy.ts` - `RecoveryReason` codes + the `RECOVERY_COPY` headline/body table the recovery surface shows. Split out so the component file exports only components (fast refresh).
- `matchPhaseHelpers.ts` - Pure helpers behind `MatchPhaseGuard`: `deriveReasonFromError` (error → recovery reason) and `computePhaseRedirect` (lineup ↔ score redirect decision).
- `ConnectionIndicator.tsx` - Calm connection indicator for the active scorer. Renders nothing while live, a quiet "Catching up…" pill while degraded, and a single calm note only after a sustained offline outage (north star: invisible robustness).
- `ConnectionIndicator.test.tsx` - Tests for ConnectionIndicator (live=nothing, degraded=quiet pill, sustained-offline=calm note + threshold).

#### Coin Flip (`/components/coinflip/`) — reusable, context-free 50/50

#### Game Room (`/rooms/`) — Units 3+ (the room the games plug into)
- `deviceId.ts` - Mint-once per-browser id in localStorage (`game-room:device-id`) — a SEAT is a DEVICE because Supabase bills per socket; a refresh or second tab is the same device, a tablet is a new one. Throwing storage → one stable id for the page load
- `deviceId.test.ts` - Stable across calls + simulated reload; fresh storage = new id; throwing storage still stable
- `useRoomHeartbeat.ts` - Beats `room_heartbeat` every 30 s while the room screen is visible; pauses when the tab hides (the grace window keeps the seat) and beats at once on return; failures logged + ignored. The room OWNS its activity signal — games contribute nothing, so a free room is never swept mid-play
- `useRoomHeartbeat.test.ts` - Mount + interval + unmount, disabled/no-room no-op, hidden/visible pause-resume, failure swallowed
- `useRoomRealtime.ts` - ONE channel per device over the room's table list. Tab hidden past `HIDDEN_RELEASE_MS` (2 min = server presence grace; shared `@/realtime/useHiddenRelease`, re-exported here) → channel released, reopened on return (a backgrounded desktop tab stops holding a connection; a visible screen is never touched): `rooms` (id filter) + `room_phones` (room_id) → invalidate `rooms.detail` EXACTLY (phones live inside it); each listed game table → its own `rooms.table` key. Drops heartbeat-only UPDATEs. EVERY SUBSCRIBED (first included) invalidates the detail PREFIX (realtime never replays). `rooms` DELETE → `roomGone`. Table list change = teardown + `removeQueries` old table keys + rebuild. `shared=false` = no socket, status `live`. Status via `classifySubscribeEvent`
- `useRoomRealtime.test.ts` - 14 tests on a fake channel + real QueryClient: bindings/filters, per-table invalidation, heartbeat noise dropped, `roomGone`, table-list rebuild (cache dropped, no rebuild on same list), every-SUBSCRIBED prefix invalidation, binding-mismatch → `error`; hidden past the window releases + return re-subscribes and refetches, a short hide or a visible idle tab never touches the channel
- `roomChangeFilter.ts` - Pure "only the heartbeat column moved?" check (`onlyIgnoredColumnsChanged`, `HEARTBEAT_COLUMNS`). Compares `old` vs `new` column by column; fails OPEN on a missing/partial `old` (the RLS shape) — see PRE_LAUNCH_CHECKLIST
- `roomChangeFilter.test.ts` - Ignored-only → true; rendered column → false; jsonb compared structurally; null/partial old → false
- `RoomsIndexPage.tsx` - `/rooms` (GATED non-prod): "Start a room" → `CreateRoomDialog` → `create_room` on this device → navigate in; "Rooms you're in" (`useMyRooms`) with Open links. Any member starts a FREE room; sharing is behind the host gate inside the dialog
- `RoomListRow.tsx` - One row of the Rooms list: game name, host / open-to-others line, **Open**, and for the host a **Delete** behind a confirm ("Delete this room? Anything in it is gone.") calling the existing `close_room` via `useCloseRoom`. Rooms no longer self-delete, so this is how a host clears out finished or unused rooms without opening them
- `RoomsIndexPage.test.tsx` - Delete from the list: host confirms → `close_room` + row leaves (real QueryClient, API modules mocked); cancel → no call; guest-only row → no Delete; refusal → toast, row stays. Create: the game's `defaultSettings` are forwarded to `create_room` (dialog stubbed)
- `RoomPage.tsx` - `/rooms/:roomId` (GATED): header (game name via registry + connection status AS TEXT, shared rooms only), `PlayersChip`, `GameSlot`, and `RoomActions` at the bottom. Wires `useRoomRealtime` + `useRoomHeartbeat` (beats only once this device has a seat). `RoomEnded` on null query OR `roomGone`. A device with no phone row is offered "Take a seat" instead of the game
- `RoomPage.test.tsx` - Registry renders the game; Setup vs Play by `isReady`; unknown key → notice; host controls host-only; realtime + heartbeat wiring; no-seat → Take a seat; roomGone / null → ended; free room copy
- `JoinRoomPage.tsx` - `/rooms/join/:joinToken` (GATED, member route = the sign-in funnel): `get_room_by_token` → game + host + seat line → one Join → `join_room(token, deviceId)` → navigate into the room. Refusals (`full`, `not_shared`) are in-page sentences; a gone room → `RoomEnded`
- `JoinRoomPage.test.tsx` - Card + single button; Join calls with token + device and navigates; gone → ended; `full` copy with hint replaces the button; `not_shared` copy
- `RoomEnded.tsx` - The one "This room has ended" screen (closed / swept / stale link), with a Back-to-rooms link; optional `detail` override
- `PlayersChip.tsx` - The room's ONE line about who is here: a small `Players 3 of 4` chip (every screen in the house, host included — the host's devices eat seats so "guests out of 3" would be an unstable denominator; numerator is the HOUSE count so the chip always answers "can one more get in?", with a panel line when the host's other rooms hold the difference), tap → compact Popover panel with the screen list, the host's per-row × (remove), and the invite (or "Open to others" on a free room). Chip is `h-7 text-xs`; rows are `py-1`; the panel does NOT repeat the seat count (it is on the chip you just tapped). Replaced the seat-counter button + always-open list, which said the same thing twice and left a phone no room for the game (Ed, 2026-10-09). `Players N` = THIS room; `N open` = the HOST'S house
- `PlayersChip.test.tsx` - 12 tests: label for every seat state (incl. "full" and a free room); panel lists screens with their words; invite + door taps; host can remove others but never their own row; a guest gets no remove at all
- `seatCopy.ts` - `emptySeatsLabel`, `seatLine` (join page), `playersChipLabel` + `elsewhereNote` (the chip) — the seat picture as words, in one place
- `InviteSheet.tsx` - Bottom sheet: black-on-white QR of the join URL + `CopyLinkButton`. At zero seats the QR gives way to "another host joining opens more". Code titled "Room: {game}" (`InviteSheet.test.tsx`).
- `PhoneList.tsx` - The room's GUEST LIST — one line per SCREEN with word tags (`you` / `host` / `left` when they used Exit / `away` when they just went quiet); server-computed `is_present`. Optional `onRemove` renders a host-only × per row (never on the viewer's own). Rendered only inside `PlayersChip`'s panel
- `GameSlot.tsx` - The room's only contact with a game: registry lookup → `Setup` until `isReady(settings)`, then `Play`; unknown key → notice. `onStart` = `set_room_game` with the same key (wipe + new settings)
- `RoomActions.tsx` - The two ways out, at the BOTTOM: **Exit room** (everyone — drops this device's row via `leave_room` so the seat frees immediately, then navigates; the room keeps running) and **End room** (owner only, AlertDialog confirm → `close_room` → `/rooms`). Replaced `RoomHostControls`: "Switch game" and "Make private" were deleted 2026-10-10 — a room is cheap, so a different game is a different room
- `RoomActions.test.tsx` - 6 tests: Exit calls leave_room then navigates; a failed leave still lets you out; a guest gets Exit but never End; End gates behind the confirm then closes and leaves; backing out does nothing; a refused close toasts and stays put
- `CreateRoomDialog.tsx` - Game picker (RadioGroup over `listGames()`) + the shared toggle (disabled with a note unless `useIsOperator`). Create-only since 2026-10-10 (the switch mode went with the button). Dumb: `onSubmit(game, shared)` returns a problem sentence or null
- `roomJoinUrl.ts` - `roomJoinUrl(token)` → `${origin}/rooms/join/<token>` — the one builder for QR + copy link
- `roomRefusalCopy.ts` - `RoomRefusal` → one sentence a person can act on (incl. `table_not_ready` missing-part wording for developers)
- `games/types.ts` - THE PLUG-IN CONTRACT: `GameDefinition { key, name, description, tables, screens: {min,max}, Setup, Play, isReady, defaultSettings? }` — `screens` is the game's OCCUPANCY, stored on the room row and enforced at the door; `defaultSettings` is written onto the room at create (`p_settings`) as the game's one source of defaults, `GameSetupProps` (`onStart(settings)`), `GamePlayProps` (`roomId, myPhone, phones, settings, isHost`). A game keys its queries with `queryKeys.rooms.table`
- `games/registry.ts` - `gameKey → GameDefinition` (code-side; data-side later). `getGame`, `listGames`, `gameName` (falls back to the key), `RESERVED_TABLES`, `MAX_GAME_TABLES`. Lists `coin_flip` always and `race` ONLY when `!isProduction` (GATED here, read per call, so the picker and `GameSlot` close together)
- `games/registry.test.ts` - Unknown key → undefined + fallback name; every entry honours the contract (1–3 unique, non-reserved tables; Play + isReady present; a game with no Setup is always ready); race = 2 screens + `['room_races']` + defaults; coin flip unchanged; gate: production lists no race

##### Race tenant (`/rooms/games/race/`) — Room Race Unit 6, the second game (GATED non-prod)
- `definition.ts` - `RACE: GameDefinition` — key `race`, table `room_races`, screens 2/2, no `Setup`, `isReady` always true, `defaultSettings = RACE_DEFAULT_SETTINGS`
- `raceDefaults.ts` - THE one source of the room race's settings: `base` 5, `break_rule` `winner_breaks`, `game_type` `eight_ball` (+ `RACE_SETTING_KEYS`). SQL holds no copy — a room missing a key is refused `missing_setting`
- `RoomRace.tsx` - The `Play` screen: only the host's member in the room → "invite someone in"; else `open_room_race` → `<ScoreRace extras={false}>` named from the room's phones; finished → `RunItBack`; earlier races below. A non-player sees the race read-only (ScoreRace)
- `RoomRace.test.tsx` - 10 tests: two members → ScoreRace on the opened id, winner-only, names; lone host (one or two devices) → invite, open not asked; open refusal in words; Run it back request / waiting / accept+deny / refused toast; spectator gets no controls; after accept the new race + earlier result listed
- `RunItBack.tsx` - Under a finished race: players get "Run it back"; the asker sees "Waiting for <them> to answer"; the other player gets Accept / Deny; a spectator sees who asked. Words, never colour
- `EarlierRaces.tsx` - The room's earlier races, one line each: "Race 1: Ed 5, Jack 3 — Ed won." (settled games only)
- `roomRaceApi.ts` - The game's own reads/writes: `listRoomRaces` (`room_races` + each race's result), `openRoomRace` / `requestRoomRaceRematch` / `answerRoomRaceRematch` RPC wrappers, `RoomRaceRefusal` union, `ROOM_RACES_TABLE`
- `useRoomRace.ts` - TanStack hooks, every key under `queryKeys.rooms.table(roomId, 'room_races')` (`…,'open'` and `…,'list'`) so the room's channel refreshes open + list + Run it back on both phones; an accept's new link row re-runs the open → the new race
- `roomRaceRefusalCopy.ts` - Every room-race refusal as a sentence (settings refusals → "start a new Race room")

##### Coin flip tenant (`/rooms/games/coinflip/`) — Unit 6, the first game
- `definition.ts` - `COIN_FLIP: GameDefinition` — key `coin_flip`, table `room_coin_flips`, `Play = RoomCoinFlip`, no `Setup` (who calls is per flip), `isReady` always true. The registry entry
- `RoomCoinFlip.tsx` - The `Play` screen: latest flip row → controlled `<CoinFlip>` (viewer = my phone; caller/flipper = the row's phones; call/face = the record). Taps → RPCs; the room's channel brings the row back to both phones. No row / "Flip again" → `CoinFlipSetup`. `key={flip.id}` remounts per flip
- `RoomCoinFlip.test.tsx` - No row → setup with "they call, I throw" default + swap; alone → door copy; caller phone gets heads/tails → `call_room_coin`, flipper waits; flipper gets throw → `throw_room_coin`, caller waits; a face → same winner on both phones; Flip again → panel until a new row
- `CoinFlipSetup.tsx` - Pick the other phone (RadioGroup; `away` tagged), "I call, they throw" switch, "Flip for it". Alone in the room → "A flip takes two phones" pointer at the door
- `coinFlipApi.ts` - The game's own reads/writes (the room never imports it): `getLatestRoomFlip` (from `room_coin_flips`), `startRoomCoinFlip` / `callRoomCoin` / `throwRoomCoin` RPC wrappers, `CoinFlipRefusal` union, `COIN_FLIP_TABLE`
- `useRoomCoinFlip.ts` - TanStack hooks keyed with `queryKeys.rooms.table(roomId, 'room_coin_flips')` — the one rule that makes a game live in a room. Writes invalidate the same key
- `coinFlipRefusalCopy.ts` - Every flip refusal as a sentence (mostly races: "The coin has already landed.")
- `types.ts` - Participant / Call / Face / FlipResult / RandomSource. No playerId or teamId anywhere — a player and a team are the same `{ id, name }` shape, which is what lets one component serve league play, tournaments and individual races
- `flipCoin.ts` - Pure flip rules with no React and no ambient randomness: `tossCoin`, `resolveFlip`, `assignFaces`, `shuffleOrder`, plus `quickFlip` (the flip as a headless two-outcome randomizer for callers that need a result without a screen). Random source is injected
- `Coin.tsx` - The coin visual — rotateX spin via a CSS transition, no keyframes and no global CSS so it drops in anywhere. Face shown as a letter AND spelled out; honors prefers-reduced-motion
- `CoinFlip.tsx` - The reusable coin flip component: two participants in, one winner out. Two modes on one state machine (idle → calling|assigned → flipping → result): CALLED (one player calls, the OTHER throws) and QUICK (app assigns faces, shows the assignment as its own beat, then flips). Winner announced by name, never by color alone. CONTROLLED path (Game Room Unit 6): `controlled={{ call, face, onCall, onThrow, onFlipAgain? }}` renders FROM an external record — phase derived from the record, taps reported up, face never tossed locally, no shuffle, random never consulted; mounting with a face shows the result at once, a face ARRIVING spins. Without `controlled`, unchanged
- `flipCoin.test.ts` - Tests for the flip rules; pins both boundaries of the random source, asserts occurrence not ratio so it cannot flake
- `CoinFlip.test.tsx` - Component tests across both modes and both roles; fake timers with fireEvent (userEvent deadlocks under fake timers); + 7 controlled-path tests (record → phase, taps reported up, random untouched, same winner on both devices, Flip again → new record)

#### Player Components (`/components/player/`)
- `TeamCard.tsx` - Player team card ⚠️ **DUPLICATE** (also in `/components`)

#### Modal Components (`/components/modals/`)
- `DayOfWeekWarningModal.tsx` - Day of week warning
- `DeleteLeagueModal.tsx` - League deletion confirmation
- `DeleteSeasonModal.tsx` - Season deletion confirmation
- `PendingInvitesModal.tsx` - Modal showing pending placeholder player invites to users after login
- `ApprovedJoinModal.tsx` - **Onboarding cascade (Unit 3 notify)** — "you're on the team!" popup mounted app-wide in MemberLayout; tells a joiner the moment they're approved (even if they closed the tab) and routes to their team, stamping acknowledged so it shows once.
- `SecurityDisclaimerModal.tsx` - Security disclaimer
- `SetupGuideModal.tsx` - Setup guide
- `WeekOffReasonModal.tsx` - Week off reason — prompts for a custom week-off label; takes an optional `initialReason` to pre-fill the holiday/championship name when the week already has a conflict flag (re-seeded each open; operator can override). Tested in `WeekOffReasonModal.test.tsx`.

#### Preview Components (`/components/previews/`)
- `ApplicationPreview.tsx` - Application preview

#### Privacy Components (`/components/privacy/`)
- `ContactInfoExposure.tsx` - Contact info visibility
- `contactVisibilityOptions.ts` - The contact-visibility option list + `getVisibilityLabel` / `getVisibilityDescription` lookups.

#### Re-up + Finance helpers (new files only; folders not yet fully indexed)
- `reup/CaptainReupSyncer.tsx` - App-level, mount-once component that pops the captain re-up modal when `useCaptainReupPrompt` returns teams.
- `operator/finances/individualAwards.ts` - Payout-calculator award helpers: `newAwardId` + `defaultIndividualAwards` starter set.
- `VisibilityChoiceCard.tsx` - Visibility choice ⚠️ **DUPLICATE** (also in `/leagueOperator`)

#### Root-Level Components (`/components/`)

> These should be categorized or moved to feature directories

- `AllPlayersRosterCard.tsx` - All players roster
- `AlertDialog.tsx` - Alert/info dialog with OK button (success/warning/error/info)
- `ConfirmDialog.tsx` - Confirmation dialog with Cancel/Confirm buttons
- `InfoButton.tsx` - Info button with tooltip
- `HighlightMatch.tsx` - Shows the part of a text matching a search in bold, full-strength text (no background; readable without color). Any search results list can use it; on in Find a League
- `HighlightMatch.test.tsx` - Marks the "91" in a zip; any case, every place; trims; typed symbols are plain; nothing for blank or spelling-only matches
- `MultiPickWithAny.tsx` - Pick-several toggle buttons with an "Any" button in front (Any picks them all; un-picking one turns it off); check mark + aria-pressed; quick taps allowed. Used for Player Pool days and games
- `MultiPickWithAny.test.tsx` - Any picks all / clears; un-picking one turns Any off
- `backTapLock.ts` - One double-tap lock shared by every page header back arrow, so a double click goes back one page, not two (the second click lands on the next page's arrow). Tested in `__tests__/PageHeader.backDoubleTap.test.tsx`
- `SignInFirstLink.tsx` - Link to a signed-in-only page that, for a visitor, opens a "Sign in first" dialog explaining why (Sign in returns them via `?redirect`). Used by Become a League Operator's Start Application. Tested in `SignInFirstLink.test.tsx`
- `NonProdGate.tsx` - Shared route gate for GATED features (dev + staging render children; production redirects to `/`). Wrap the ROUTE and gate every DOOR with the same `!isProduction`; flip together when un-gating. Users: Handicap Calculator (`tools/calc`), Game Room (`rooms/**`). Promoted from `handicapCalculator/` in Game Room Unit 7 so deleting the calculator cannot take the room's gate with it
- `InstallAppCard.tsx` - **Install the app** — platform-adaptive PWA install entry: Android/desktop fire the native install prompt; iPhone (Safari) + Android-without-a-captured-prompt open a step-by-step add-to-home-screen instructions modal. Renders nothing when already installed or unsupported. Self-contained (drop-in); used at the top of Player Settings. Tested in `InstallAppCard.test.tsx`.
- `InvitePlayerModal.tsx` - **✅ Phase 8** Captain invite modal for placeholder players
- `InvitePlayerModal.test.tsx` - The Email button reads "Save & Email" until the address is saved; a failed save sends nothing; a good save then sends
- `invite/ShareLinkSection.tsx` + `invite/ShareLinkSection.test.tsx` - Share a link: ready-to-send message, the link, and its QR code. QR-first mode (`qrTitle` / `qrCaption`) shows the code open at the top with what scanning does (team and organization QR codes)
- `invite/CopyTextButton.tsx` + `invite/CopyTextButton.test.tsx` - A button that copies its text and says "Copied!" (used by the captain's invite options)
- `invite/DeviceHandoffForm.tsx` + `invite/DeviceHandoffForm.test.tsx` - Device Handoff form inside the invite window (the player makes their account on the captain's phone); a refusal shows its own words.
- `scan/ScanCodeButton.tsx` - "Scan a QR code" button (reads team and organization QR codes) that opens the in-app QR scanner (Ed 2026-12-27); big on the no-teams screen, small on My Teams.
- `scan/ScanCodeDialog.tsx` (+ `.test.tsx`) - "Scan a QR code" on the one Scanner: team / organization / tournament / room / website codes open their page (another copy of the site opens there); a player's code says a captain scans it.
- `scan/Scanner.tsx` - **The one QR scanner** (Ed 2026-12-29): told which kinds it takes; reads a code, hands back the right kind, says what's wrong otherwise and keeps scanning. Every scan button opens this.
- `scan/readCode.ts` (+ `.test.ts`) - The only parser of our QR links: text → {kind, key, path} (team, organization, tournament, room, player incl. placeholder claim, website), or null when not ours (https rackemleagues.com or this site only).
- `scan/wrongCodeMessage.ts` (+ `.test.ts`) - "That's a team code. Scan the player's own code…" — what was scanned and what to scan instead.
- `scan/useQrCamera.ts` - The camera part of the Scanner (+ `cameraProblem` wording).
- `scan/loadQrScanner.ts` - Loads the `qr-scanner` library only when the scanner opens (own module so tests can swap it).
- `InviteStatusBadge.tsx` (+ `.test.tsx`) - **✅ Phase 9** Badge showing invite status on PP cards: Invited / Expires in 2 days (last 48 hours, onboarding 3.2) / Expired / Declined (in words, not colour alone)
- `MatchCard.tsx` - Match card
- `MemberCombobox.tsx` - Member selection combobox
- `ShareAppCard.tsx` - Share the app: a code titled "Website: Rack'em Leagues" + copy/share link (Home, Profile). Test: `ShareAppCard.test.tsx`
- `ShareAppFold.tsx` - The app's QR code folded at the bottom of My Teams ("Share the app", closed until tapped). Test: `ShareAppFold.test.tsx`
- `qr/` - **QR codes** (Ed 2026-12-29): every code stands for one thing and says so
  - `codeKinds.ts` - The six kinds (website, organization, team, tournament, room, player) + `codeTitle(kind, name)` → "Team: Sharks"
  - `LabeledQrCode.tsx` - A code that can't be shown without its title (+ optional caption). Test: `LabeledQrCode.test.tsx`
  - `QrImage.tsx` - The image itself, always black on white so cameras read it in any theme
  - `index.ts` - Barrel
- `playerPicker/` - **Player Picker** (Ed 2026-12-29): the one player search, replacing MemberCombobox / MemberSearchCombobox one screen at a time (PlayerCombobox deleted 2026-12-31)
  - `PlayerPicker.tsx` - Search box over the organization's Player Pool; optional `scopes` (2+ = filter chips) and `actions` slot (e.g. Scan player, + Placeholder); reports a pick via `onPick`. Test: `PlayerPicker.test.tsx`
  - `PlayerPickerDialog.tsx` - The picker in a window: title, picker, Cancel at the bottom; full screen on phones; a pick closes it. Test: `PlayerPickerDialog.test.tsx`
  - `PlayerPickerField.tsx` - Form field for choosing one player: shows who is chosen, tap opens `PlayerPickerDialog`, X clears. Used by Manage Players and Add Staff. Test: `PlayerPickerField.test.tsx`
  - `ScopeChips.tsx` - Filter chips (hidden when only one scope); labels in `scopeLabels.ts`
  - `PlayerResults.tsx` - Result list + its states (searching, failed, nobody found)
  - `PlayerResultRow.tsx` - One tappable player: name, number, Placeholder badge
  - `ScanPlayerButton.tsx` - "Scan player": the Scanner for player codes only; an open code hands back the player (closed code / placeholder claim code say why). Test: `ScanPlayerButton.test.tsx`
  - `scannedPlayerProblem.ts` - A player code read while adding can be a placeholder's claim code: refused with what to do instead
  - `NewPlaceholderButton.tsx` - "+ Placeholder": explains first why registering is better, then the existing placeholder form. Test: `NewPlaceholderButton.test.tsx`
  - `playerCodeGate.ts` - Gate: player codes (Scan player, My player code, /player-code page) are staging-only until Ed tests with a real phone. Test: `playerCodeGate.test.ts`
- `PaymentCardForm.tsx` - Low-level card-entry form ($0 mock verify → returns a tokenized `PaymentCardData`). Used inside `PaymentMethodSetup`.
- `PaymentMethodSetup.tsx` - **Reusable "set up a payment method" panel** — the no-charge-now reassurance (caller supplies the charge timing) + `PaymentCardForm` verify → returns the card. Used by the tournament paid flow (`PaymentMethodDialog`); the LO application should adopt it (see `LIST_FOR_ED.md`). Test: `PaymentMethodSetup.test.tsx`.
- `NameLinkTrigger.tsx` - The tappable name shared by PlayerNameLink and TeamNameLink (same look everywhere). Test: `NameLinkTrigger.test.tsx`
- `PlayerNameLink.tsx` - Player name link; popover with profile / message / report / block, plus operator actions (opens InvitePlayerModal for PPs)
- `PlayerCurrentTeams.tsx` + `PlayerCurrentTeams.test.tsx` - "Teams this season" section in the name popover (onboarding 2.7): each team with its league, or "Not on a team this season"; loads only while open.
- `SetStartingHandicapsModal.tsx` - Operator dialog to set a player's starting handicaps (3v3, 5v5); opened from PlayerNameLink
- `SetStartingHandicapsModal.test.tsx` - Pre-fill, 5v5 range check, save and cancel
- `usePlayerSocialActions.ts` - Send-message and block/unblock actions behind PlayerNameLink
- `ProtectedRoute.tsx` - Route protection HOC
- `ReportUserModal.tsx` - User reporting modal
- `SponsorLogos.tsx` - Sponsor logo display
- `TeamCard.tsx` - Team card ⚠️ **DUPLICATE**
- `TeamNameLink.tsx` - Team name link
- `TeamRosterList.tsx` - Team roster list
- `VenueListItem.tsx` - Venue list item

---

### 🎣 Hooks (`/hooks/`)

#### Data Fetching & State
- `useCurrentMember.ts` - Current member data
- `useOperatorId.ts` - Operator ID lookup
- `useUserProfile.ts` - User profile data
- `usePendingReportsCount.ts` - Pending reports count
- `useTournamentSearch.ts` - Tournament search
- `useQueryStates.tsx` - **Unified query error/loading handler** - Consolidates multiple TanStack Query states into single check

#### Real-time & Messaging
- `useRealtime.ts` - Supabase realtime subscriptions
- `useMessages.ts` - Message management
- `useConversations.ts` - Conversation management
- `useConversationParticipants.ts` - Conversation participants
- `useUnreadMessageCount.ts` - Unread message count

#### League & Season Management
- `useScheduleGeneration.ts` - Schedule generation
- `useSeasonSchedule.ts` - Season schedule data

#### Team & Match Management
- `useTeamManagement.ts` - Team management
- *(`useMatchLineup.ts` was extracted into the dedicated `/hooks/lineup/` subtree — see Lineup Hooks below.)*
- `useMatchScoring.ts` - Match scoring state (data fetching)
- `useTiebreakLineupRedirect.ts` - Backstop on the scoring page: a tied match whose tiebreak lineups are not both locked sends the team to the lineup page (polls the tiebreak record until it exists). Fixes the phone that lost the completion race being stranded on /score.
- `useTiebreakLineupRedirect.test.tsx` - Redirects once the record loads; waits + re-fetches while missing; stays put once both tiebreak lineups lock.
- `useMatchScoringMutations.ts` - Match scoring mutations (database operations). **Many-eyes Layer-2:** each vouch path (`handleConfirmScore`, `confirmOpponentScore`) now also appends a `confirm` row, and the wipe paths (`confirmOpponentScore` accept-vacate, `denyOpponentScore` deny-score) append a `vacate` marker, via `api/mutations/appendConfirmation.ts` — officiality writes stay first/authoritative. **Amendment D:** `handleConfirmScore` re-reads the match_games row before writing; if another initiator already wrote a winner during the modal grace period, it compares results via `resultsDiffer` — agreement → just append the new initiator row alongside (strongest confirmation); disagreement → auto-clear the game's winner fields + append both initiator row and vacate marker + toast the user to re-enter. **Amendment E:** `denyOpponentScore` counts distinct endorsers (post-latest-vacate confirm rows) before wiping; ≤2 (the standard officiality pair) wipes as before; >2 (extras endorsed) skips the wipe, records a vacate marker, and toasts the denier — the dissent flag surfaces it; vacate-and-rescore remains the deliberate correction path. **Amendment I:** `confirmOpponentScore` non-vacate branch reads the fresh match_games row before writing and runs a 3-step check (opponent's column set, my column null, modal snapshot still matches current official). Only writes the officiality column when all three pass; ALWAYS appends the vouch row regardless. Toasts the user when the state diverged so they know their tap landed but didn't lock officiality (Sally's stale-modal-after-auto-clear scenario + any future state-divergence case). **Unit 7 (Phase 3):** all three mutations (`handleConfirmScore`, `confirmOpponentScore`, `denyOpponentScore`) now read `matches.status` at entry and bail with a toast when `'completed'` — belt-and-suspenders behind `MatchEndVerification`'s nav-off so a sub-second race between finalization and page navigation can't mutate `match_games` on a finalized match.
- `api/mutations/paymentMethods.ts` - **PAID card-on-file writes.** `upsertDefaultPaymentMethod` — saves the player's DEFAULT card (from `PaymentCardForm`'s mock token) to `payment_methods`, replacing the existing default in place (one-default-per-member). Only token + last4/brand stored; raw PAN/CVV never leave the form.
- `api/mutations/designations.ts` - **Designations store writes.** `grantDesignation({memberId, designation, source, endsAt, grantedBy})` inserts an active designation row (used by Become a Host). Interim client-side write (A8) pending the security pass; fails if the member already holds it (partial-unique).
- `api/queries/paymentMethods.ts` - **PAID card-on-file read.** `getDefaultPaymentMethod(memberId)` → the member's default saved card, or null (seeds the create flow: show the card form vs. reuse the card on file).
- `api/hooks/usePaymentMethods.ts` - TanStack hooks: `useDefaultPaymentMethod` (read, enabled once a memberId exists) + `useSaveDefaultPaymentMethod` (upsert + invalidate).
- `api/hooks/useDesignationMutations.ts` - `useGrantDesignation` — grants a designation (e.g. `host`) and invalidates that member's designations so the capability lights up immediately.
- `api/mutations/brackets.ts` - **Tournament bracket tool / Unit 3 + 7 (+ PAID A1/A2).** Write ops: `sweepStaleBrackets` (Unit 7 — best-effort `sweep_stale_brackets` RPC call, swallows errors), `createBracket` (setup status; DB-generated share_token; sweeps stale brackets FIRST — cleanup-on-create; **paid:** accepts `premiumFeatures`/`gameType`/`paymentMethodId`, sets tier=paid when any feature is checked), `setParticipants` (resolves seed order by mode — random is Fisher–Yates FROZEN here so a persisted bracket is never re-derived — then replace-inserts seed 1..N), `startBracket` (runs the pure engine then persists via the `start_bracket` RPC atomically), `advanceWinner` (guarded advance via `advance_bracket_winner` RPC; returns whether it advanced), `closeBracket` (status='closed' tombstone, NOT a hard delete). Seeding-mode resolution + engine call live here; the RPCs own the atomic/guarded DB work.
- `api/queries/brackets.ts` - **Tournament bracket tool / Unit 3.** `getBracket(id)` = authed organizer view (bracket + participants + matches via parallel selects); `getBracketShare(shareToken)` = the PUBLIC read via the `get_bracket_share` RPC (names only; `{found:false}` on unknown token) — kept in the same file (no single-export share file). Row + share-view types exported here.
- `api/hooks/useBrackets.ts` - **Tournament bracket tool / Unit 3 + 8.** TanStack Query hooks: `useBracket`/`useBracketShare` reads (staleTime 0 — live during play; `useBracketShare` also polls 15s while live as an anon-realtime fallback), `useBracketsByCreator` (index list, Unit 8), + `useCreateBracket`/`useSetParticipants`/`useStartBracket`/`useAdvanceWinner`/`useCloseBracket` mutations that invalidate the `queryKeys.brackets.*` keys.
- `api/queries/rooms.ts` - **Game Room / Unit 3 reads.** `getRoom(id)` / `getRoomByToken(token)` → the `room_state` jsonb (row + derived seats + phones with SERVER-computed `is_present`) or `null` once gone (`{found:false}` is never an error); `getMyRooms(memberId)` — rooms the member has a device in, one entry per room, via `rooms` ⟵ `room_phones!inner` (proven against the real DB in `rooms.queries.db.test.ts`)
- `api/mutations/rooms.ts` - **Game Room / Unit 3 writes.** Thin wrappers over the room RPCs: `createRoom`, `joinRoom`, `roomHeartbeat`, `setRoomGame`, `setRoomSettings`, `setRoomShared`, `closeRoom`. Results are `{ok:true,…} | RoomRefused` with a typed `reason` union so pages can phrase every refusal; only transport throws
- `api/hooks/useRooms.ts` - **Game Room / Unit 3 hooks.** `useRoom` (polls every 15 s as the realtime FALLBACK while the room exists, stops at `null`), `useRoomByToken`, `useMyRooms`, and the write hooks, each invalidating `rooms.detail(id)` — the PREFIX of every game-table key
- `api/hooks/useRooms.test.ts` - Wiring tests: enabled gate, poll on/off, refusal returned as data, invalidation of the room prefix
- `api/hooks/useTeamRosterWithMembers.ts` - Cached roster **with member names/numbers**, behind the `TeamNameLink` popover (tap a team name anywhere → see who is on it). Lazy: `enabled` is the popover's open state, so a standings table of a dozen teams fetches nothing until one is asked about. **Distinct from `useTeamRoster` in `useTeams.ts`**, which returns membership ids only — they keep SEPARATE cache keys (`teams.rosterWithMembers` vs `teams.roster`), because two shapes under one key would let whichever query ran first decide what the other consumer got back.
- `api/mutations/appendConfirmation.ts` - **Many-eyes Layer-2 / Unit 2 + Amendment B.** The single best-effort "record a vouch" path: appends to `game_confirmations` (confirm or vacate marker), never touches `match_games` officiality, never throws into scoring; append-only (exact re-tap = no-op, change of mind = new row), no-op when match finalized or no confirmer. **Amendment B:** `isInitiator: boolean` is a REQUIRED param — `handleConfirmScore` passes `true` (filled the details from scratch), `confirmOpponentScore` + vacate paths pass `false`. The no-exact-dup guard ignores `is_initiator` (same data + same person = same vouch, even if role label differs). **Scoring participation modes / Unit A:** optional `autoConfirmed` param (default false) recorded on the row — `confirmOpponentScore` passes `true` from the two auto-confirm call sites (scan + handlePlayerClick auto-branch), false elsewhere; integrity metric only.
- `useScoringParticipationModes.ts` - **Scoring participation modes / Unit C.** Owns the two opt-in scoring modes with consequence-scaled persistence: **Auto-Confirm** (sessionStorage keyed by match — survives a refresh but clears on leaving the page, via a deferred clear-on-unmount that cancels on remount so StrictMode's dev double-fire doesn't wipe it) and **I'm-Not-Scoring** (localStorage keyed by match — lasts the whole match). The two are mutually exclusive (each setter turns the other off).
- `useGameDisplayMode.ts` - **Scoring participation modes / Unit D.** Owns the games-list column ordering (`break-rack` | `home-away`), lifted out of `GamesList` so the list's header bar AND the settings gear both drive it in sync. localStorage, global + forever (a pure display preference — least-consequential setting persists longest). Optional `{ storageKey, defaultMode }` lets another scorer keep its own preference — the room race starts on home-away (Player 1 left) under `rackem-race-display-mode`.
- `__tests__/useScoringParticipationModes.test.ts` - **Participation-modes hook tests** (8 cases) — mutual exclusion, match-keyed persistence for both modes (survives a fresh-mount "refresh"), Auto-Confirm clears on a real unmount (off-on-leave) while I'm-Not-Scoring does not, and the StrictMode unmount→remount cancels the deferred clear. Fake timers drive the deferred-clear macrotask.
- `useRosterEditor.ts` - Roster editing
- `appendToRoster.ts` - A newly added player goes to the bottom of the roster list, never into a gap left by a removal. Test: `appendToRoster.test.ts`
- `useSpectateMatch.ts` - Hook used by the spectator views to subscribe to a live match.

#### Form & Validation
- `useProfanityFilter.ts` - Profanity filtering — two-tier rule: when `isMinor(date_of_birth)` is true the filter is forced ON and `canToggle: false` (R4 under-18 enforcement); otherwise respects `members.profanity_filter_enabled`. DOB is optional, so unknown-age falls back to the user's stored preference.
- `__tests__/useProfanityFilter.test.ts` - **Profanity filter hook tests** (10 cases) — loading state, fail-open on error / no data, forced ON for known minors (incl. day-before-18th-birthday boundary), adult preference both directions, null DOB respects preference, null `profanity_filter_enabled` coerces to false.
- `useOperatorProfanityFilter.ts` - Operator profanity filter
- `useChampionshipAutoFill.ts` - Championship date autofill

#### Utilities
- `useDebouncedValue.ts` - A value that updates only after it stops changing for a moment (search boxes ask once per pause). Test: `useDebouncedValue.test.ts`
- `useLocalStorage.ts` - Local storage hook

#### Playoff Hooks (`/hooks/playoff/`)
- `usePlayoffSettingsReducer.ts` - Playoff settings state management with useReducer pattern

#### Lineup Hooks (`/hooks/lineup/`)

Lineup-page workhorse hooks. Extracted from the monolithic `useMatchLineup` so each one has a single responsibility and can be tested independently.

- `useLineupState.ts` - Owns the in-flight lineup form state (slots, substitute flags) before persistence.
- `useLineupPersistence.ts` - Save/load mutations for the lineup row + optimistic update wiring. In tiebreaker mode lock/unlock flip ONLY the lock flag — players, handicaps and team bonus stay as initially locked.
- `useLineupPersistence.test.ts` - Pins the tiebreaker rule: tiebreaker lock/unlock send only `locked`/`locked_at`; normal pre-match lock/unlock unchanged. Also pins that the first lock never sets `started_at` (the database does).
- `useLineupValidation.ts` - Pre-submit validation (roster coverage, handicap totals, duplicate nicknames).
- `useMatchPreparation.ts` - Drives the `prep_match` RPC + reads/writes the prep status banner state.
- `useOpponentStatus.ts` - Tracks the opponent's lineup state for the "waiting on opponent" UI. In a tiebreak it is handed the opponent's TIEBREAK lineup (same slot + locked shape).
- `useHandicapCalculations.ts` - Computes per-player + per-team handicap totals from the current lineup.
- `useFargoStartPointsNegotiation.ts` - Fargo start-points negotiation flow (proposal, confirm, override).
- `useTiebreakerLineup.ts` - **Tiebreak mode of the lineup page, against the tiebreak record** — per-position choices (match lineup players, double duty counted), pick/clear/lock/unlock writing `match_tiebreaker_lineups` only; handicaps copied from the match lineup. Never writes `match_lineups`.
- `index.ts` - Barrel exports.

---

### 🛠️ Utilities (`/utils/`)

#### Tournament Bracket UI (`/brackets/`)

- `BracketsIndexPage.tsx` - **Brackets index (Unit 8).** The `/brackets` landing surface behind the gated "Brackets" nav entry: lists the current member's active brackets (setup/live/complete, closed excluded) as links into each with a status badge, a "New bracket" action, and a first-run empty-state CTA. Test: `BracketsIndexPage.test.tsx`. **Now TWO lists:** tournaments you're running and tournaments **you're playing in** — the second fixes a dead end where a player who joined by QR had no route back from inside the app (keep the tab open, or go find the code again). Joined rows link to the PLAYER's view (`/brackets/join/:joinToken`), not the organizer's, and badge "Waiting" when that's their standing. Headings only appear when both lists exist, and someone playing in a tournament they didn't create no longer gets the first-run pitch.
- `PublicBracketPage.tsx` - **Public bracket share page (Unit 6).** The no-auth `/brackets/share/:shareToken` page: reads names-only data via the `get_bracket_share` RPC (verified anon-callable), reuses `BracketTree` read-only, stays live via realtime + a 15s polling fallback (anon realtime unproven). Unknown/closed/swept token → a funnel-friendly "This bracket has ended" state with a "Create your own bracket" CTA. Test: `PublicBracketPage.test.tsx`.
- `BracketView.tsx` - **Organizer live bracket view (Unit 5).** The authed `/brackets/:bracketId` page: renders the live tree, tap-to-advance a ready match's winner (AlertDialog confirm → `advanceWinner`; a no-op advance toasts "already decided"), champion banner + Close action when complete, read-only when not `live`. Data-derived (recomputes from fetched rows) + live via `useBracketRealtime`. Test: `BracketView.test.tsx`.
- `BracketTree.tsx` - **Bracket tree renderer (Unit 5).** Lays out rounds as horizontally-scrolling columns; double-elim uses a tabbed Winners/Losers/Grand-Final surface (v1 mobile layout), single-elim shows just the winners tree. Pure presentation from the view-model; backs both the organizer (interactive) and public (read-only) views.
- `MatchCell.tsx` - One match cell: two slots (name / "—" TBD), winner bolded; a ready match's filled slots are tappable buttons in organizer mode.
- `bracketViewModel.ts` - **Pure render model (Unit 5).** `buildBracketView(participants, matches)` → names resolved per slot, winner flags, matches grouped by side+round; `isSlotPickable`; `championName` (terminal-match winner, preferring an activated reset). Consumed by both views; structurally accepts DB rows AND the share-RPC shape. Test: `bracketViewModel.test.ts`.
- `useBracketRealtime.ts` - Subscribes to this bracket's `bracket_matches` (+ the `brackets` row) filtered by `bracket_id` and invalidates the given query key. Mirrors `useMessagingRealtime`; relies on `REPLICA IDENTITY FULL` for filtered UPDATE events.
- `CreateBracketFlow.tsx` - **Create-bracket flow orchestrator (Unit 4 + PAID A2).** Lightweight linear flow (details → participants → review) for an authed organizer; on submit runs create → setParticipants → startBracket then navigates to `/brackets/:id`. **Paid:** loads the player's card on file, renders the `PremiumFeaturesSection` on the details step, saves a verified card to `payment_methods` on first premium-feature enable, and passes `premiumFeatures`/`gameType`/`paymentMethodId` to `createBracket`. On failure the bracket stays in `setup` (retryable) + toasts. Test: `CreateBracketFlow.test.tsx`. **PAID C3 fork:** with `real_players` checked there is no player list to type — the flow stops after Details (stepper hidden, button reads "Create & add players"), creates the tournament in `setup`, and hands off to `paid/BracketSetupPage`, which owns Start AND the checkout charge for that path.
- `paid/premiumFeatures.ts` - **PAID A2 catalog.** Plain constant list of premium features (real players, self-scoring, handicap races, venue/tables, alerts) — key/label/blurb/priceCents — that drives the checklist. Helpers `getPremiumFeature`, `totalPriceCents`, `formatPrice`. v1: listed so the checkout works end-to-end; most aren't functional yet (their engines are later brainstorms); prices are illustrative placeholders (Jack sets real pricing). Test: `premiumFeatures.test.ts`. `hasPremiumFeature(features, key)` is the **gate every feature reads** — each one is sold separately, so each must gate separately (sign-up links must not imply the entry-fee tracker, or vice versa); it also absorbs the nullable `premium_features` so a free tournament can't slip through a call site. `chargeBreakdown(keys)` itemises a charge for the checkout card — lines, subtotal, the cap's discount, and a total pinned by test to equal `totalPriceCents`; an unknown key (a retired feature) is skipped rather than rendered as a blank row.
- `paid/PremiumFeaturesSection.tsx` - **PAID A2** — the "Premium features" checklist on the create page. Each feature is a checkbox + blurb + $1 price; turning one ON with **no card yet** opens the generic `PaymentMethodDialog` (once), otherwise enables immediately; OFF is immediate. Shows a **"payment method established"** indicator, the preview total ($5 cap), and "not charged now — only when you start". Test: `PremiumFeaturesSection.test.tsx`.
- `paid/participantKind.ts` - **PAID B2** — `participantKind(entry)`: `registered` (member_id set) vs `walkup` (no member) — the branch point later features read. Derived, not stored.
- `paid/participantIdentity.ts` - **PAID B1** — `resolveParticipantIdentity(entry, member?)`: a registered player → nickname-primary + player number + home (same-name disambiguators); a walk-up → typed name only. Pure + guarded (never throws). Test: `participantIdentity.test.ts`.
- `paid/EntryFeePanel.tsx` - **PAID — entry-fee tracker** (the `payment_tracker` $1 feature). Organizer-only paid/unpaid checklist of who's paid their tournament entry fee (CASH collected outside the app — no money runs through us). Toggles `bracket_participants.entry_fee_paid` via `useSetEntryFeePaid`; shows an "X of Y paid" count. Rendered on the live tournament view (`BracketView`) only when the tournament bought the feature. Test: `EntryFeePanel.test.tsx`.
- `paid/PaymentMethodDialog.tsx` - **PAID A2** — the GENERIC "set up a payment method" popup (not tied to a feature). Shown once when the organizer turns on their first feature with no card on file: sets up the player's reusable card via `PaymentCardForm` ($0 mock), a clear "we are NOT charging now — only at checkout when you start" note, and a "Verify card" button.
- `paid/JoinHopperPage.tsx` - **PAID C3** — the **player's live tournament page** (`/brackets/join/:joinToken`), where a scanned QR / opened link lands. Not a one-shot "you're in" confirmation: joining happens on arrival and is announced with a toast, and the page itself is a live view (realtime on the hopper) of the room filling up. Two tabs — **Players** always, **Bracket** the moment the organizer starts. A signed-out visitor still SEES the tournament (the read is names-only) and is offered sign-in that returns here with `?redirect`; a `name_taken` result sends them to their profile. Test: `JoinHopperPage.test.tsx`.
- `paid/PlayerTournamentView.tsx` - **PAID C3** — the Players tab: where the viewer stands, then who's in and who's waiting. Deliberately COMPACT (rows, not cards) — it's read one-handed on a phone in a bar, and a card per fact pushed the player lists off screen. **Entry-fee status appears ONLY for the viewer's own entry**; the page hangs on a wall, so listing who still owes would make it a debt board. Test: `PlayerTournamentView.test.tsx`.
- `paid/TournamentRulesBar.tsx` - **PAID C3** — the tournament's rules as one wrapping line of chips, directly under the name: game, single/double elimination, how many losses knocks you out, and the grand-final rule when it applies. Second on the page because "what am I walking into" is the next question after "right tournament?" — and on a phone it has to cost a line, not a card. Test: `TournamentRulesBar.test.tsx`.
- `gameTypes.ts` - The games a tournament can be played as — **single source**. Previously a list inside `DetailsStep` plus a second, drifting copy of the labels inside `tournamentRules` (which rendered "9-ball" where the create page said "9-Ball"). The create page, the organizer's info tab and the player-facing rules line now all read this. `gameTypeLabel` falls back to the raw value rather than "Unknown", since the column is free-form in v1.
- `paid/AddMyNameCard.tsx` - **PAID C3** — what a signed-out player sees, in the order that serves them: **"You're not signed in"** + Sign in (carrying `?redirect` back here), then a short case for registering, then **"Or play as a guest"** — a name up to 12 characters. Guest is last but never buried; the walk-in who'll never install an app must still get on the list. The register button carries **no** redirect on purpose: `Register` doesn't navigate on success and its OAuth handoff returns to the app root, so promising a trip straight back would be a lie — the copy says to scan again instead. Rejections render inline beside the box, not as a toast that vanishes mid-read. Test: `AddMyNameCard.test.tsx`.
- `paid/walkupMemory.ts` - **PAID C3** — the per-tournament note in a walk-up's own browser (`bracket-walkup:<joinToken>`), so returning to the same tournament recognises them. Keyed per token, so a name entered for one tournament never appears on another. A **convenience, not truth**: the page re-checks it against the live list every visit and drops it if the organizer removed them. Every access try/catch-wrapped — storage throws outright in some private modes. Test: `walkupMemory.test.ts`.
- `paid/tournamentRules.ts` - **PAID C3** — `tournamentRules(bracket)`: the tournament's rules as label/value lines for a player (format, **how many losses puts you out**, the grand-final reset when it applies, the game). Omits an unset field entirely rather than showing a blank — a blank reads as a missing answer, no line reads as "not part of this tournament". Test: `tournamentRules.test.ts`.
- `paid/HopperView.tsx` - **PAID C3** — the organizer's setup screen for a paid tournament: a sticky count bar over three STACKED groups — **In the tournament** (admitted; what Start seeds) → **Waiting to be added** (scanned/linked/added candidates) → **Past players** (sticky roster, one tap to add). Stacked not tabbed because admitting bounces between the groups. Reads `useBracketHopper` + `useBracketRoster`; writes via admit / set-paid / eject / add-registered, all of which invalidate both reads. Test: `HopperView.test.tsx`. Carries the **"Add anyone still waiting when I start"** choice, because it is a standing rule about THIS list rather than a checkout option — shown even when nobody is waiting yet, and off by default.
- `paid/hopperGroups.ts` - **PAID C3** — `buildHopperGroups(entries, roster)`: splits the hopper by `status` into the official + waiting groups (official in seed order, waiting in arrival order), resolves every row's display identity, and flags names shared across ANY of the three groups so the view insists on the disambiguators. Pure; the no-duplicates guarantee it depends on comes from `get_bracket_roster`. Test: `hopperGroups.test.ts`. Past-player rows carry a `key` (member id, or `walkup:<name>` for a remembered walk-up, which has no id).
- `paid/HopperEntryMenu.tsx` - **PAID C3** — a tappable hopper row + its action menu. Waiting rows offer **Add as paid / Add as unpaid** (admit); official rows flip the paid flag; both offer **Remove** behind a two-click confirm whose copy comes from `removalConsequence`. Candidate rows show how the player arrived (Scanned in / Joined by link / Added by you). **All money language is gated on `trackEntryFees`** (`payment_tracker`): without it, admitting is a single "Add to tournament" and there are no Paid/Unpaid badges or Mark-as-paid item — the stored flag just defaults to unpaid, unseen.
- `paid/removalConsequence.ts` - **PAID C3** — the one true sentence for the Remove confirm, which has three answers: a registered player stays in Past players; an ADMITTED walk-up's name stays (the walk-up roster remembered it); a walk-up who was only ever waiting was never saved and would have to be re-typed. Pure + own file so the promise can't drift from what the roster triggers actually keep. Test: `removalConsequence.test.ts`.
- `paid/PastPlayerMenu.tsx` - **PAID C3** — the past-player row's action menu, so every name on the setup screen behaves the same way (tap for a menu). **Add to this tournament** re-adds them; **Forget this player** is the housekeeping valve on an otherwise sticky list, behind a two-click confirm whose copy is explicit that it changes the saved list and nothing about any tournament they've played. Test: `PastPlayerMenu.test.tsx`.
- `paid/HopperIdentityLine.tsx` - **PAID C3** — one player's name block, shared by all three groups: nickname-primary in bold with `#number · City, ST` underneath, a `walk-up` tag for accountless entrants, and an explicit warning when a name is shared on-screen and there is nothing to tell them apart.
- `paid/HopperGroup.tsx` - **PAID C3** — presentational section wrapper for one hopper group: heading + live count, and per-group empty copy that says what would fill it.
- `paid/AddRegisteredPlayer.tsx` - **PAID C3** — the organizer's search-add: find a player **by name or player number** and put them in the waiting room. Wraps the app's existing `MemberSearchCombobox` rather than growing a second search. **Registered players only** and **"All" chip only** — placeholders belong to a league's team structure, and My Org / State / Staff are league scopes a tournament organizer (a player with no org) can't use. Excludes anyone already in the hopper, since the database would refuse them and an always-failing option is worse than none. Test: `HopperView.test.tsx`.
- `paid/AddWalkupForm.tsx` - **PAID C3** — the organizer's type-a-name entry on the setup screen. A typed name creates a **walk-up** (no account; the name is the whole identity) in the waiting room, alongside the two self-service paths (QR / join link). Keeps the text on a failed add so nothing is lost, and swallows the rejection because the caller owns the toast. Duplicate names are allowed on purpose — two people really can both be Slim, and the screen flags a shared name rather than refusing it. Searching for a REGISTERED player by name is a separate piece, not built. Test: `AddWalkupForm.test.tsx`.
- `paid/BracketSetupPage.tsx` - **PAID C3** — the setup screen (`/brackets/:bracketId/setup`) a "Real players & sign-up" tournament sits on between creation and Start, while players join by QR/link. Hosts `HopperView`, copies the **join link** (`join_token`, never the view-only `share_token`), and owns Start as a three-step hand-off: `finalize_bracket_hopper` → `start_bracket` (the same call the free flow makes) → `chargeForStart` LAST, so a failed start can't leave a charged-but-not-started tournament. An already-started bracket redirects to its bracket view. Test: `BracketSetupPage.test.tsx`. Layout: a **setup card whose tabs sit at ITS bottom** (Info / Players — they belong to the card, not the screen), and **Start & pay as a separate card below it**, so starting is reachable from whichever tab the organizer is on. **Tab-budget note:** nearly every premium feature configures BEFORE the bracket is drawn (venue, tables, alerts, handicaps, payouts), so this one tab set is where crowding lands — mobile takes 4 comfortably and 5 at most, so combine as features arrive rather than adding one per feature. **Two guards in front of Start, in order:** (1) if players are still waiting and the sweep choice is off, a three-way confirm — add them and start / start without them / go back — since a bracket can't be redrawn and leaving someone out must be a decision, not an omission; (2) `ConfirmStartDialog`, the final look at the FINAL count and the exact charge. Order matters: the waiting answer changes the count, so the confirm comes second to show a number that's actually true. The waiting warning's buttons read by weight: the two real choices share a row at equal width (**Start without them** in the new `warning` variant, **Add them** primary), with **Go back** smaller and plainer underneath.
- `paid/BracketInfoTab.tsx` - **PAID C3** — the organizer edits the tournament while it's still in setup: name, game, format, and the grand-final rule (offered only for double elimination). These were set once on the create page and then unreachable, which is wrong for a tournament that deliberately sits in setup all evening — a name gets typed in a hurry and the game often isn't decided until people turn up. Save is disabled until something differs, and the draft is NOT reset by a background refresh (the page has realtime, which would otherwise delete half-typed edits). Locked after start, enforced by the mutation's `status='setup'` guard, not just by hiding the form. Test: `BracketInfoTab.test.tsx`.
- `paid/bracketDestination.ts` - **PAID C3** — `bracketDestination(bracket)` / `usesHopperSetup(bracket)`: which page a tournament opens at, in ONE place so the index and the bracket view can't disagree. A sign-up tournament in `setup` opens on its **hopper** (it sits there on purpose while players scan in); everything else — free tier, and paid without sign-up — opens on the bracket. Both halves are required: no feature means no hopper to show, and a started tournament has no use for the setup screen. Test: `bracketDestination.test.ts`.
- `paid/LateEntryDialog.tsx` - **PAID** — seat a latecomer in an unused bye. Reached from the **Add player** action on a bye cell in the live bracket. Blunt about the consequence, because it un-decides a match somebody was already told they won: "Slim has a bye. Adding someone here gives them an opponent, so Slim plays this round after all." Refusals render inline beside the box, not as a vanishing toast.
- `paid/JoinQrPoster.tsx` - **PAID C3** — the printable / big-screen join sign (`/brackets/:bracketId/qr`, organizer-only). A full PAGE, not a dialog, because one page prints as one sign to tape around the bar and the same page thrown on a TV is already the right shape. Available from creation (`join_token` is DB-generated on insert). QR forced **black-on-white** rather than theme colours — it has to survive printing and scanning across a dim room, and a themed QR in dark mode is unreadable both ways. `print:hidden` chrome + `window.print()`, matching `LmsResultsSheet`. Test: `JoinQrPoster.test.tsx`. Also offers **SVG / PNG downloads** so the organizer can drop the code into their own flyer.
- `paid/qrExport.ts` - **PAID C3** — saves the join QR as a file for an organizer's own flyer. **SVG** (vector — stays crisp blown up to poster size, what design tools want) and **PNG** at 1024px (for tools that reject SVG), rasterized via an off-screen canvas with an explicit white fill so a transparent export can't become an unscannable code on a dark flyer. `svgToString` adds the `xmlns` a standalone .svg needs to open at all (inline SVG in HTML doesn't need it) and clones rather than mutating the displayed node. Right-click is NOT a substitute — browsers only offer "copy image" on an `<img>`. Test: `qrExport.test.ts`.
- `paid/joinUrl.ts` - **PAID C3** — `joinUrl(joinToken)`: the one builder for the player-facing join URL, now shown in three places (copied from setup, encoded in the QR, and printed underneath it as typed-fallback text). If those drifted, the fallback would send people somewhere the QR doesn't. Encodes `join_token`, never the view-only `share_token`.
- `paid/StartTournamentPanel.tsx` - **PAID C3** — the Start control: a live "Starting with N players" count (reflecting the waiting-list sweep choice), the itemised charge, and the Start / Start & pay button. The sweep choice itself lives with the waiting list it describes, not here. Test: `StartTournamentPanel.test.tsx`.
- `paid/ChargeBreakdownPanel.tsx` - **PAID C3** — the collapsed accordion on the checkout card ("2 features · $2.00"), wrapping the shared `ChargeReceipt`. Closed by default: the price on the button is the headline, and the itemisation is for whoever wonders what it covers. Test: `ChargeBreakdownPanel.test.tsx`.
- `paid/ChargeReceipt.tsx` - **PAID C3** — the itemised charge, laid out like a receipt: items left with amounts in a right-hand column, a rule, then **Total pushed over beside its amount** and set a step larger (a total styled like the rows above reads as one more thing being charged). Tabular figures so prices line up; **Subtotal + discount lines when the $5 cap bites**, so the arithmetic reconciles on the page. Shared by the checkout card's accordion AND the final confirm, so the money glanced at and the money approved come from one component — two receipts computed separately is how a checkout drifts into showing two numbers.
- `paid/ConfirmStartDialog.tsx` - **PAID C3** — the last tap before anything irreversible. Start draws a bracket that can't be redrawn AND charges a card, so it confirms the two facts worth checking: the FINAL player count (after any waiting-list decision, so it can differ from the card behind it) and the exact charge. The confirming button names the amount — "Pay $2.00 and start" — rather than a bare "Confirm", so nobody taps a charge blind.
- `useCreateBracketForm.ts` - Local form-state hook for the create flow: fields (name/format/reset/seedingMode/**gameType**/**premiumFeatures**/**cardOnFile**), participant add/remove/up-down-reorder, `togglePremiumFeature`, `setCardOnFile`, step nav, derived validation (name, 2–64 count, duplicate soft-warning). `MAX_PARTICIPANTS = 64`.
- `steps/CreateStepper.tsx` - Step indicator (Details → Players → Review) above the create card — numbered, current highlighted, done shows a check. Theme-token styled.
- `steps/DetailsStep.tsx` - Step 1: name + game select + **format as selectable bordered rows (label + description)** + (double-elim) grand-final-reset switch.
- `steps/ParticipantsStep.tsx` - Step 2: add plain-text names, remove, reorder via up/down (mobile-safe). Enforces the 64 cap. Empty state when none added.
- `steps/ReviewStep.tsx` - Step 3: seeding mode **as selectable bordered rows** + round-1 pairing preview (numbered list; byes marked; "random" shows a dashed draw-at-start note).
- `steps/pairingPreview.ts` - Pure helper mapping the engine's `roundOnePairs` seed pairs onto ordered names for the review preview. Test: `pairingPreview.test.ts`.

#### Tournament Bracket Engine (`/utils/bracket/`)

- `seeding.ts` - **Bracket seed placement + byes (Unit 2).** `nextPow2`, `seedSlots` (standard recursive spread ordering so seeds 1 & 2 can only meet in the final), and `roundOnePairs` (pads to the next power of two, assigns byes to the top seeds — a seed above the field size is a bye/null). Pure; does NOT use the league `playoffGenerator` (power-of-two-only, no byes).
- `generateBracket.ts` - **Bracket generation engine (Unit 2).** `generateBracket(participantCount, {format, grandFinalReset})` → the in-memory match tree (`GeneratedMatch[]`). `generateSingleElim` builds the winners tree as exactly N−1 matches (a bye is NOT a match — the top seed starts in round 2) with `next_match` pointer wiring. Pure + deterministic (works on seed positions only; seeding-mode order is resolved upstream once). Dispatches to `doubleElim.ts` for double-elim. Tests: `generateBracket.test.ts` (19). Types: `src/types/bracket.ts`.
- `doubleElim.ts` - **Double-elimination generation (Unit 2b).** `generateDoubleElim(N, reset)` → winners + losers bracket + grand final (+ conditional reset). WB round r loser drops to LB round 2r-2 (cross-seeded to reduce rematches); LB alternates major (meets WB drops) / minor (LB survivors) rounds. Byes handled by a PRODUCER MODEL + `resolve()` contraction (a half-bye match passes its one real player through; fully-phantom → downstream bye), so bye "matches" never appear and the output is exactly 2N−2 rows (+1 for reset). Pure/deterministic; "works, not perfect" cross-seeding.

#### Date & Time

> **CRITICAL**: Always use `formatters.ts` for timezone-safe date handling

- `formatters.ts` - **Timezone-safe date utilities** (parseLocalDate, formatLocalDate, etc.)
- `inviteExpiry.ts` (+ `.test.ts`) - `expiringSoonLabel(expiresAt, now)`: "Expires in 2 days" / "Expires in under a day" inside a pending invite's last 48 hours, else null (onboarding 3.2).
- `age.ts` - **Age calculation utilities** — `calculateAge(dob)` and `isMinor(dob)` built on `parseLocalDate` so DOB strings anchor to the local calendar (avoids the UTC off-by-one-day bug). Consumed by `useProfanityFilter` for R4 under-18 enforcement; returns `null` / `false` for missing or malformed DOB.
- `__tests__/age.test.ts` - **Age util tests** (10 cases) — `calculateAge` null/malformed/whole-years/birthday-not-yet/birthday-today; `isMinor` unknown DOB → false, clear minors → true, day-before-18 → true, exact 18th birthday → false, adults → false. Uses `vi.setSystemTime` to pin "today" to 2026-05-12.
- `holidayUtils.ts` - Holiday detection and handling

#### Schedule & Matchup
- `scheduleGenerator.ts` - Schedule generation logic
- `scheduleUtils.ts` - Schedule utilities
- `scheduleReflow.ts` - Pure blackout re-flow logic (re-date play weeks around skips, no match changes)
- `scheduleReflowApply.ts` - Persists a re-flow plan to the DB (edit-page blackout add/remove)
- `scheduleToggle.ts` - Pure week-off toggle decisions (remove/add/prompt, past-or-played warn)
- `scheduleDisplayUtils.ts` - Schedule display helpers
- `matchupTables.ts` - Matchup table utilities
- `conflictDetectionUtils.ts` - Schedule conflict detection; also exports `extractHolidayName` (strips a conflict name's " (...)" timing suffix → bare label, for seeding a week-off reason). Tested in `conflictDetectionUtils.extractHolidayName.test.ts`.

#### LMS Schedule Export (`/utils/lmsExport/`, `/utils/xlsx/`, `/utils/download.ts`)
- `lmsExport/buildLmsSchedule.ts` - **Pure LMS export resolver.** Turns a season schedule into LMS's shape: teams numbered 1..N by case-insensitive alphabetical name (bye included, normalized to "Bye Team" — matches LMS's own numbering), a play-week grid (`away @ home` per match; blackout/break/playoff-TBD + NULL-team matches skipped), and a verification stats block (home/away counts + opponent frequency) mirroring LMS "View Statistics". Minimal structural input (not tied to either `WeekSchedule` type). Tested in `__tests__/buildLmsSchedule.test.ts` (5).
- `lmsExport/lmsScheduleToXlsx.ts` - Serializes the export to LMS's exact two-sheet .xlsx (Schedule grid + Teams legend, no headers, Schedule-then-Teams order), decoded from a real LMS export sample. Stats deliberately NOT written (LMS computes its own). Tested via unzip round-trip in `__tests__/lmsScheduleToXlsx.test.ts` (3).
- `xlsx/writeXlsx.ts` - **Minimal generic .xlsx writer.** Cell matrices → multi-sheet workbook `Uint8Array`; numbers as numeric cells, strings as inline strings (no shared-strings/styles). Hand-written OpenXML parts + `fflate` zip (few-KB bundle cost vs a full Excel lib). Reusable.
- `download.ts` - Browser download helpers: `downloadTextFile` (CSV/text) + `downloadBytes` (binary, e.g. generated .xlsx). Object-URL + hidden-anchor, no network.

#### Match Running Totals (`/utils/match/`)
- `isByeMatch.ts` - **The one "this matchup is a BYE, not a real match" predicate.** `isByeMatch(home, away)` → true when either side is `status='bye'`. Single source of truth every match-machinery guard keys on (table assignment, lineup entry, manual-scoring eligibility) so they can't drift. `manualScoringEligibility.hasTwoRealTeams` and the lineup page both route through it. Tested in `__tests__/isByeMatch.test.ts` (6 cases).
- `findByeTeamId.ts` - `findByeTeamId(schedule)` → the season's BYE team id, read from the schedule's team `status` (never an empty slot, which is a playoff TBD). Feeds the week editor's "BYE" choice, since its team list is active-only. Tests: `__tests__/findByeTeamId.test.ts`
- `composeMatchThresholds.ts` - **System-agnostic match threshold composer** (lineup-swap recalibration, Unit 2). Given resolved prefs + both (post-swap) lineups, returns the six `*_to_win/tie/lose` columns. Builds a SystemModule via `buildSystemFromPreferences` and dispatches on the resolved `handicapMechanism.kind` — NEVER on `handicap_type`. Extended-finish (`extra_games`) delegates to `calculateHandicapThresholds` for byte-identical parity with match prep; head-start (Fargo start-points) recomputes the weaker team's credit fresh from ratings into `*_to_tie`. Replaces the deleted `recalculateMatchThresholds` handicap-type heuristic in `matchLineups.ts`. Tested in `src/__tests__/unit/composeMatchThresholds.test.ts` (percentage/points/fargo/none parity + modularity-invariant source grep).
- `computeMatchRunningTotals.ts` - **Per-mutation running-totals calculator** (Phase 5 Unit 5.5) — pure helper that filters confirmed regular games, runs the snapshot's points calculator, and returns `{ home_games_won, away_games_won, home_points_earned, away_points_earned }`. Eager recompute on every scoring mutation keeps the match row consistent with the live scoreboard. Tiebreaker games and unconfirmed games are excluded from regular running totals.
- `auditScoringConsistency.ts` - **Match-completion scoring-consistency audit** (Phase 5 Unit 5.6) — pure `compareRunningTotals(actual, expected)` helper that returns per-field discrepancies between the match row's stored totals and a fresh recompute. Match record is never modified — divergence is logged to `app_logs` for the dev to investigate. Reusable for on-demand audits.
- `engineRunningTotals.ts` - **Strand-B engine running-totals (post-flip source of truth).** `computeEngineRunningTotals` runs the NEW modular Points System engine (`src/systems/points-system/match-adapter.ts`) on the frozen prep snapshot (snapshotted threshold columns + LOCKED `match_lineups` ratings/team-bonus) and returns the four totals the match row is written with; `runningTotalsDiffer` is the audit comparator. Never throws — returns `null` on any failure so `updateMatchRunningTotals` falls back to legacy `computeMatchRunningTotals` (which also stays on as the auditor: "two paths audit each other"). Was the shadow auditor pre-flip; the roles reversed at the flip.
- `engineInputs.ts` - **The pure middle of the engine scoring path** (split out 2026-11-17): `buildThresholdInputs` (player handicap sums + the FROZEN home team bonus — 0 in playoffs, players' own handicaps always count) and `computeEngineTotalsFromLineups` (locked lineups + games → running totals, null → legacy fallback). Shared by `computeEngineRunningTotals` and the season replay test so the replay tests the real glue
- `scoringSnapshot.ts` - `readScoringSnapshot` (points calculator / params / win condition / per-game allocator from `system_snapshot`; null → caller falls back) and `thresholdsFromMatchRow`. Shared by `updateMatchRunningTotals` and the season replay test
- `__tests__/computeMatchRunningTotals.test.ts` - **Running-totals tests** (10 cases): confirmation filtering, tiebreaker exclusion, linear_above_threshold above/tie/below bands, LOCKED tie-band-with-tiebreaker invariant, accumulated_per_game (Fargo 10-7), null calculator, unknown calculator
- `__tests__/engineInputs.test.ts` - 10–8 at par 9 scores +1/−1 (league rule, not code output); team bonus home-only; playoffs keep player handicaps; null without both lineups
- `__tests__/runningTotalsDiffer.test.ts` - the engine-vs-legacy disagreement alarm: any games-won difference or a real points difference raises it; float noise does not (U8)
- `__tests__/scoringSnapshot.test.ts` - snapshot settings + defaults + null fallback; threshold column mapping
- `pendingConfirmations.ts` - **Data-derived live-scoring handoff** — pure helpers that compute "which games need MY action" from the `match_games` rows: `gameNeedsMyConfirmation` (opponent scored + confirmed, I haven't), `gameHasPendingVacateForMe` (opponent requested an undo, derived from `vacate_requested_by` so the requester never self-prompts), plus `buildConfirmationItem` / `buildVacateConfirmationItem`. Run on every load/refetch/poll so the confirm + vacate prompts survive a dropped realtime event (delayed, never lost). Realtime stays the fast path. **Many-eyes Layer-2 / Unit 4 + Amendment C:** `decidePendingAction` + `gameNeedsMyConfirmation` accept an optional `PersonalConfirmContext` (built once per render by `buildPersonalConfirmContext` from `game_confirmations` + `memberId`) so the prompt fires per-PERSON, not per-side. Context now uses `initiatorSidesByGameId: Map<string, Set<'home'|'away'>>` (a *set* — multiple initiators per side are valid) derived from `is_initiator=true` rows explicitly. When BOTH sides have initiators (cross-side modal race), no live prompt fires — Amendments D + F take over via the dispute path. Layer-1 column logic remains the fallback when no initiators exist for a game.
- `__tests__/pendingConfirmations.test.ts` - **Pending-confirmation tests** (34 cases): confirm + vacate predicates (Layer-1), `decidePendingAction` decision table; many-eyes Unit 4 + Amendment C — `buildPersonalConfirmContext` (initiator sides from `is_initiator=true` only; vacate markers ignored; multiple-initiator sets handled; null memberId safe) + per-person predicates (scoring-side viewer not prompted; extras prompted until they personally vouch; cross-side race = no prompt; same-side dual initiation still prompts the other side; pre-Phase-1 games fall back to column logic).
- `deriveDissents.ts` - **Many-eyes Layer-2 / Unit 5.** Pure derivation: per game, compare each `confirm` row's snapshot against the official `match_games` result on every tracked field (winner, extras, points). Skips `confirm` rows older than the game's latest `vacate` marker so a vacate-and-rescore doesn't falsely flag prior agreers. Returns per-game dissenters + agreeing confirmers (ids only — name resolution belongs in the component).
- `__tests__/deriveDissents.test.ts` - **Dissent-derivation tests** (11 cases): empty cases (no winner, no confirmations, all agree); any-field difference flags (winner, extras, points); pre-vacate scoping (old vouches don't dissent against the new result; genuine post-rescore dissent still flags); robustness (malformed rows skipped, multiple games processed independently).
- `deriveDisputes.ts` - **Many-eyes Layer-2 / Amendment F.** Pure derivation: detects games currently in the auto-cleared "two initiators disagreed" state (Amendment D). Window-scoped to the CURRENT dispute (between the latest two vacate markers) so old resolved disputes don't resurface. Distinguished from a normal vacate-pending-rescore (no disagreement among initiators).
- `__tests__/deriveDisputes.test.ts` - **Dispute-derivation tests** (9 cases): empty cases (game still has winner, no vacate marker, normal vacate, all initiators agree); real disputes (fresh auto-clear, same-side disagreement); window scoping (resolved old dispute doesn't resurface on a new auto-clear); robustness (malformed rows skipped, multiple games independent).

#### Per-Game Allocator Room — Points System support files (`src/systems/points-system/`)

Files added 2026-06-04 for the first room of the Scoring System Workshop building. Run-time engine (existing) is unchanged; these add the data-to-object bridge, the contract-checking surface, and the registered formula recipes.

- `per-game-allocator-loader.ts` - **Unit 2 — never-throw loader.** `loadPerGameAllocator(id)` reads a row from `per_game_allocators`, unmarshals winner_side/loser_side JSONB into `SideConfig`, runs `validatePerGameAllocator`, returns `PerGameAllocator | null`. Four failure paths each catch + warn + return null (supabase error, missing row, malformed JSONB, validator rejection).
- `allocator-formula-operations/read-state-var.ts` - **Unit 3 (R11 first-class) — state-bag read recipe.** Single arg `var_name`. Reads `state[var_name]`; returns 0 + warn on missing/non-numeric. Honors the communication contract: anywhere the allocator takes a number, it can come from the state bag by name.
- `__tests__/per-game-allocator-loader.test.ts` - **Loader tests** (13 cases): happy paths for the three shapes (fixed/fixed, fixed/range, formula/range), not-found, supabase error, supabase throw, malformed JSONB (missing base, string instead of number, range missing min, non-string operationKind), validator rejection, args-shape rejection (Unit 3).
- `__tests__/composition-validator-args.test.ts` - **Validator args-shape tests** (9 cases): happy paths for all 3 ops, missing required arg, string-where-number, banana-where-side, non-string state_var_name, NaN rejected, forward-compat extra arg accepted.
- `__tests__/read-state-var.test.ts` - **read_state_var tests** (6 cases): reads numeric value by name, reads different vars, returns 0 + warn on missing, returns 0 + warn on non-numeric, returns 0 + warn on non-string var_name, declares its argsShape.
- `__tests__/runtime-allocator-safety.test.ts` - **Unit 4 safety-net tests** (4 cases): single-game throw preserves W/L for all games, every-game throw preserves W/L counts with points at 0, no exception escapes under any sequence, games_played still increments past a thrown allocator.
- `__tests__/snapshot-and-swap.test.ts` - **Unit 5 swap + parity tests** (7 cases): override swaps the 10-Point allocator slot, no override = today's behavior unchanged, explicit null = omitted, 17-Point variation end-to-end through match-adapter, `pickPointsSystem` parity, R9 historical replay stability.
- `__tests__/match-adapter.live.test.ts` - **Live-path rules the parity tests can't see** (U8 mutation gaps) — a match with no saved targets scores against the chart; a game counts only for the team that won it
- `__tests__/17-point-via-match-adapter.test.ts` - **Unit 8 17-Point acceptance** (6 cases): per-game boundaries (loser=0 → winner=17; loser=7 → winner=10; loser=4 → winner=13), named acceptance sequence (home=48, away=37), per-side sum = 17 invariant, no-override = pure 10-Point.
- `trigger-loader.ts` - **Trigger workshop — never-throw loader.** `loadTrigger(id)` reads a `triggers` row, unmarshals condition/action JSONB, runs `validateTrigger` (write-target whitelist), synthesizes default order; returns `Trigger | null`.
- `__tests__/trigger-loader.test.ts` - 9 cases: happy paths + not-found / supabase error / malformed JSONB / unknown op / out-of-whitelist target.
- `__tests__/composition-validator-trigger.test.ts` - 13 cases: standalone `validateTrigger` structural checks + `allowedTargets` whitelist.
- `composition-validator.ts` now also exports `validateTrigger` (used by the trigger loader + the trigger workshop's save-time guard).

Existing files modified — `composition-validator.ts` exposes `validatePerGameAllocator` (called by the loader + the workshop's guards); declares args-shape checking against `AllocatorFormulaOperation.argsShape`. `types.ts` adds `ArgKind` / `ArgSpec` and the optional `argsShape` field. `runtime.ts` wraps the `evaluateAllocator` call in try/catch (Unit 4 backstop). `match-adapter.ts` `buildComposition` accepts `perGameAllocatorOverride`; `computeMatchRunningTotalsViaEngine` threads it through.

#### Lineup Utils (`/utils/lineup/`)

Pure helpers extracted from the lineup page. No React. Imported by both the page components and the hooks under `/hooks/lineup/`.

- `index.ts` - Barrel exports.
- `lineupValidation.ts` - Lineup-level validators (slot coverage, captain requirement, handicap totals).
- `lineupCompleteness.ts` - Computes "is this lineup ready to submit" + reasons it isn't.
- `computePrepBlockedReason.ts` - Maps `prep_match` RPC state + lineup status to a human-friendly blocked-reason string for the banner.
- `getMatchTotalGames.ts` - Returns the expected total game count for a match given its system snapshot.
- `handicapFormatters.ts` - Per-player handicap display formatting.
- `substituteHelpers.ts` - Helpers for substitute slot logic (eligibility, missing-roster-spot detection).
- `__tests__/computePrepBlockedReason.test.ts`, `__tests__/getMatchTotalGames.test.ts`, `__tests__/lineupCompleteness.test.ts`, `__tests__/substituteHelpers.test.ts` - Tests for the four most load-bearing helpers.

#### Standings + Tiebreaker (`/utils/standings/`, `/utils/tiebreaker/`)
- `standings/sortStandings.ts` + `__tests__/sortStandings.test.ts` - Sort helper for the standings table (W → Pts → Games tiebreak chain).
- `tiebreaker/gameNumbers.ts` + `__tests__/gameNumbers.test.ts` - Game-number assignment for best-of-3 tiebreakers.
- `tiebreaker/tiebreakPicks.ts` + `__tests__/tiebreakPicks.test.ts` - **Tiebreak dropdown rule** — `lineupSlotIds` (match lineup slots, double duty kept twice) and `tiebreakChoices` (match-lineup players only; disabled once picked as many times as they appear).
- `tiebreaker/tiebreakerShape.ts` + `__tests__/tiebreakerShape.test.ts` - **The one home for format → numbers** (games needed, game count, players a side) frozen onto every tiebreak record. `manual` → null (no record); `accept_tie` → best-of-3 (accidental legacy default, never a choice).

#### Misc utility files
- `fargoMatchTotals.ts` - Fargo per-match totals helpers (used by `computeMatchRunningTotals` for the Fargo path).
- `getUserTeamInfo.ts` - Looks up the current user's team membership for the active league.
- `goldenBreakRules.ts` - Golden break eligibility rules (per-game flag setter).
- `logger.ts` - Client-side logger (writes to `app_logs` when configured).
- `__tests__/age.test.ts` - already indexed above under Date & Time.
- `__tests__/calculateHandicapThresholds.characterization.test.ts`, `determineMatchResult.characterization.test.ts`, `fargoMatchTotals.characterization.test.ts`, `getTeamHandicapBonus.characterization.test.ts`, `goldenBreakRules.characterization.test.ts`, `handicapCalculations.characterization.test.ts`, `playoffGenerator.standingsSort.characterization.test.ts` - **Characterization tests** locking in pre-refactor behavior for legacy utilities; consumed by the modular handicap/scoring refactor as a regression guard.
- `__tests__/auditScoringConsistency.test.ts` - **Audit comparison tests** (7 cases): in-sync match returns ok, single-field divergence on games_won / points_earned, multi-field divergence, diff sign convention (positive = stored too high), input non-mutation

#### Team & Player
- `teamQueries.ts` - Team database queries
- `playerQueries.ts` - Player database queries
- `calculatePlayerHandicap.ts` - **Self-contained player handicap calculator** (3v3 & 5v5 support)
- `getTeamHandicapBonus.ts` - **The ONE team handicap bonus helper.** `getTeamHandicapBonus(matchId, handicapType)`: points system only, 0 in a playoff week, floor(win gap ÷ 2 or 3) per the league's resolved `team_handicap_variant` (none → 0). Pure rule exported as `computeTeamBonus`. Used by the lineup screen and every match-setup path so they can't disagree.
- `handicapCalculations.ts` - Player handicap calculations, substitute options and the 3v3 diff cap (team bonus moved to `getTeamHandicapBonus.ts`)
- `calculateHandicapThresholds.ts` - Calculate handicap thresholds for matches
- `nicknameGenerator.ts` - Player nickname generation

#### Handicap System (`/utils/handicap/`)
- `get3v3GamesNeeded.ts` - **Hard-coded 3v3 handicap chart** (25 rows, -12 to +12 range)
- `get5v5GamesNeeded.ts` - **Hard-coded 5v5 BCA handicap chart** (7 ranges, percentage-based)
- `index.ts` - **Unified handicap interface** (getGamesNeeded; now delegates through SystemModule resolver)
- `__tests__/getGamesNeeded.characterization.test.ts` - **Characterization tests** locking in pre-refactor behavior (49 cases across 3v3 and 5v5 charts)

#### League, Season & Tournament
- `leagueUtils.ts` - League utilities
- `seasonUtils.ts` - Season utilities (getMostRecentSeason, hasExistingSeasons)
- `tournamentUtils.ts` - Tournament utilities

#### Messaging
- *(`messageQueries.ts` was migrated into `src/api/queries/messages.ts` and `src/api/queries/conversations.ts` — see API Layer.)*
- `messageFormatters.ts` - Message formatting helpers (timestamps, previews).
- `messageValidators.ts` - Message validation (length, content, profanity gates).
- `profanityFilter.ts` - Profanity filtering shared util (consumed by `useProfanityFilter` + `messageValidators`).

#### Membership & Reporting
- `clipboard.ts` - `copyText(text)` — copy that works OUTSIDE a secure context. `navigator.clipboard` exists only on HTTPS/localhost, so reaching a dev server by its LAN address (to test on a phone) or an embedded webview makes it throw — exactly where sharing a link matters most. Falls back to a throwaway `<textarea>` + `execCommand`, and returns false rather than claiming success so the caller can offer the text another way. Extracted from `ShareAppCard`, which had the only correct implementation; `ShareLinkSection` and both bracket copy buttons now use it. Test: `clipboard.test.ts`.
- `membershipUtils.ts` - Membership utilities. `getMembershipStatus` (rolling-365-day) + `getDuesYearStatus` (**calendar-year** status — `Paid YYYY` / `Expired YYYY` / `Never Paid`, timezone-safe via `parseLocalDate`; used by the dues roster + any paid/unpaid summary so those surfaces agree).
- `reportingQueries.ts` - Reporting queries

---

### 🎨 Services (`/services/`)

High-level business logic services

- `leagueService.ts` - League business logic
- `seasonService.ts` - Season business logic
- `championshipService.ts` - Championship logic

---

### 🔌 API Layer (`/api/`) **NEW - TanStack Query**

> **Purpose**: Centralized database access layer with automatic caching, deduplication, and optimistic updates
> **See**: [CENTRAL-DATABASE-IMPLEMENTATION.md](CENTRAL-DATABASE-IMPLEMENTATION.md) for migration plan

#### Core Configuration
- `client.ts` - **QueryClient configuration** with optimized defaults for caching
- `queryKeys.ts` - **Type-safe query key factory** (single source of truth for cache keys)

#### Queries (`/queries/`) - Read Operations
*Migration from `/utils/*Queries.ts` in progress*

- `members.ts` - **✅ Member queries** (getCurrentMember, getMemberProfile, getOperatorId, etc.)
- `matchGames.ts` - **Handicap game history** — `fetchHandicapHistory`: regular games + tiebreak credits from the record (anti-sandbagging rule: tiebreak wins count, losses never), newest-N window, league-first then all leagues. Renamed from `fetchPlayerGameHistory` to end the clash with playerGameHistory.ts.
- `tiebreakSlots.ts` - **Tiebreak credit source** — `fetchTiebreakSlots`: one entry per slot a player filled in a RESOLVED tiebreaker (won = their side won), capped at `players_per_side`; double duty counts twice.
- `matchRows.ts` - **Match row narrowing** — `narrowMatchRow` / `narrowMatchRowWithDate`: turn a raw `matches` query row into `MatchWithDetails`, narrowing ONLY the loosely-typed fields (status, match_result, team status, system_snapshot) so every other field stays type-checked. Replaced six whole-row `as MatchWithDetails` casts in matches.ts.
- `conversations.ts` - Conversation list/detail reads.
- `featsStats.ts` - Feats-of-excellence aggregation queries (break-and-run, etc.).
- `handicaps.ts` - Per-member handicap fetches.
- `leagues.ts` - League list/detail reads.
- `matches.ts` - Match list/detail reads (separate from mutations file).
- `members.ts` — see above; also exposes additional org-scoped reads.
- `memberSearch.ts` - Server-side member-search query (used by the new-message modal + operator player picker).
- `playerCode.ts` - **Player codes** — `playerCodeLink`, `openMyPlayerCode` / `closeMyPlayerCode` / `resolvePlayerCode(code, purpose)` (purpose `add_to_team`). Proven in `playerCodes.db.test.ts`
- `playerSearch.ts` - **Player Picker search** — `searchPlayers({query, scope, organizationId})` → `search_players` RPC; scope `pool` (the organization's Player Pool, minus anyone who left) or `all` (registered players). Proven in `playerSearch.db.test.ts`
- `messages.ts` - Message list/detail reads.
- `operators.ts` - Operator list/detail reads.
- `operatorStats.ts` - Operator-dashboard aggregate stats.
- `permissions.ts` - **Designations Phase 1 (slice 1)** — `getMemberStaffGrants(memberId)`: resolves a member's authority LIVE from `organization_staff` (org + named position + optional league scope), feeding the `can()` check layer. Unknown positions fail closed.
- `designations.ts` - **Designations Phase 1 (slice 4)** — `getMemberDesignations(memberId)`: a member's ACTIVE designations (e.g. `['developer']`) from the `member_designations` store. Drives the developer master key in `useUserProfile`/`usePermissions`, replacing `members.role === 'developer'`.
- `organizations.ts` - Org list/detail reads.
- `organizationStaff.ts` - Org-staff list query.
- `fetchAllRows.ts` - Pages a query past PostgREST's 1000-row response cap, which otherwise truncates SILENTLY and understates every season total. Stops on the largest page the server actually returned (not on `pageSize`, so a lowered `max_rows` can't reintroduce the bug); callers pass `{ count: 'exact' }` and a unique `.order()`.
- `players.ts` - Player list/detail reads.
- `playerCurrentTeams.ts` - `fetchPlayerCurrentTeams(memberId)` (RPC `get_player_current_teams`): a player's teams this season, with league.
- `duesRoster.ts` - `fetchLeagueDuesRoster(leagueId)` — current-season roster (players on active/upcoming-season teams) of one league with each member's `membership_paid_date`, for the Dues Roster page. League-scoped (dues sanctioning is per league).
- `playerStats.ts` - Per-player stats aggregations. Paged via `fetchAllRows`.
- `preferences.ts` - Org/league/season resolved-preference queries.
- `reports.ts` - User-report queries.
- `seasons.ts` - Season list/detail reads.
- `standings.ts` - Standings aggregation query.
- `inviteDetails.ts` - `fetchInviteDetails(token)`: an email invite's placeholder name, team, captain and the address it went to, plus nickname, venue, city, state, season and league (Ed 2026-12-23) (readable before sign-in), for the /claim-player front door (onboarding 2.1).
- `placeholderGames.ts` - `fetchPlaceholderGames(memberId)`: games per league the way stats count them (RPC `placeholder_games_by_league`), for the claim screen.
- `teamJoin.ts` - **Onboarding cascade (Unit 2)** — wraps the `get_team_join_view` RPC: resolves a team `join_token` to `{found, team_id, team_name, league_name, roster_size, spots[], viewer_request_status}`. Names only; the authz boundary while RLS is off.
- `myJoinRequests.ts` - `fetchMyJoinRequests()` / `cancelMyJoinRequest(id)`: the caller's own waiting and turned-down join requests, for the Waiting for approval card (RPCs `get_my_join_requests`, `cancel_my_join_request`).
- `joinRequestConversations.ts` - `fetchJoinRequestConversations(me, chatIds, requesterIds)`: my two-person chats with pending requesters (the Messages pin).
- `playerPool.ts` - **Player Pool** — `fetchOrganizationPlayerPool` (staff; null otherwise), `fetchPlayerPoolMembers` (staff list), `searchPlayerPools`, `fetchPublicPlayerPool({poolId} | {token})`, `fetchMyPlayerPools` (My Teams headings); proven in `playerPool.queries.db.test.ts` and `myTeamsOrgs.queries.db.test.ts`; `fetchPlayersWhoLeftPool` + `leftPoolMessage` (Edit Team pre-save check; `leftPoolMessage.test.ts`, `poolRequiredToPlay.db.test.ts`)
- `teams.ts` - Team list/detail reads.
- `tiebreakers.ts` - **Tiebreak record read** — `getMatchTiebreaker` (tiebreaker + both lineups embedded, null when none) and `tiebreakLineupFor(record, teamId)`.
- `teamStats.ts` - Per-team stats aggregations.
- `thresholdLookup.ts` - Modular threshold-chart lookup query (used by the system resolver).
- `venueDuplicates.ts` - Detects duplicate venues during creation flows.
- `venues.ts` - Venue list/detail reads.
- `__tests__/thresholdLookup.test.ts` - Tests for the threshold-chart lookup.
- `__tests__/matches.test.ts` - Tests for `getMyMatchMatches` (My Match team-scoped detection query — team/status scoping + client-side date threshold).

#### Permissions (`/permissions/`) - Authorization check layer
*Designations Phase 1 (slice 1). The one place the app asks "may this member do X, and where?"*

- `permissions.ts` - **Pure check layer** (no React/DB/clock). `can(ctx, action, scope)` + `hasOperatorAccess(ctx)`; `POSITION_PERMISSIONS` bundles (owner/admin/league_rep) ARE the role definitions (O2 — splitting a role later touches zero call sites). Additive/most-permissive-wins (O10), league scoping (O3), developer master key (D7). Mirrored into plpgsql for RLS in slice 5.
- `permissions.test.ts` - Full unit coverage of the pure rules (master key, bundles, scope, union, deny-by-default).

#### Mutations (`/mutations/`) - Write Operations
*Create/Update/Delete operations with automatic cache invalidation*

- `matches.ts` - **✅ Match mutations** (generic updateMatch for any match field updates)
- `matchLineups.ts` - **✅ Match lineup mutations** (generic updateMatchLineup + specific save/lock/unlock)
- `matchLineups.test.ts` - Team-membership check on lineup writes: a failed lookup says "couldn't reach the server", only a missing roster row says "not a member"
- `announcements.ts` - Announcement-channel mutations (post / edit / archive).
- `autoConversations.ts` - Helper mutations for the season-activation auto-chats (manual create-missing-chat path).
- `championshipDates.ts` - Championship date CRUD.
- `conversations.ts` - Conversation create/archive/leave mutations.
- `houseRules.ts` - House-rules CRUD (org-scope + league-scope rules).
- `leagues.ts` - League CRUD.
- `leagueVenues.ts` - League↔venue linking mutations.
- `members.ts` - Member CRUD (including profanity-onboarding completion writer).
- `messages.ts` - Message send/edit/delete mutations (uses the timeout wrapper).
- `operatorBlackoutPreferences.ts` - Blackout-date preference CRUD.
- `organizations.ts` - Organization CRUD.
- `organizationStaff.ts` - Org-staff invite/remove mutations.
- `playoffConfigurations.ts` - Playoff config CRUD.
- `preferences.ts` - Preference CRUD across org / league / season scopes.
- `preferenceTypes.ts` - Shared preference type definitions used by `preferences.ts`.
- `ratingMutations.ts` - Member-rating edit RPC writers (writes audit row alongside the change).
- `reports.ts` - User-report CRUD.
- `schedules.ts` - Schedule CRUD (seasons-weeks + matches).
- `seasons.ts` - Season CRUD.
- `sendInvite.ts` (+ `.test.ts`) - `sendInviteEmail`: calls the `send-invite` edge function and reports `sent` / `saved-not-sent` / `failed` from its `email_sent` answer, so the invite screens never claim a failed email was sent.
- `createInviteToken.ts` - "Invite Only" in the invite window: a pending invite with no email; team optional (none = the organization). DB-tested in `inviteFromAnywhere.db.test.ts`.
- `deviceHandoff.ts` - `createHandoffAccount({ playerId, email, password })`: Device Handoff sign-up on a one-off client (the captain stays signed in), then links the placeholder; `HandoffError` carries the words the form shows.
- `declineInviteFromEmail.ts` - "This isn't me" on the invite landing page: uses the email's one-time key on a one-off client, declines via `reject_invite_as_me` (email must match), ends that session; the device is never signed in.
- `teamJoin.ts` - **Onboarding cascade (Unit 3)** — `submitJoinRequest(token, claimedMemberId?)` wrapping the `request_team_join` RPC; the only join-request write path.
- `playerPool.ts` - **Player Pool** — `setPlayerPoolOpen`, `joinPlayerPool` (link token = invited; every answer optional, incl. games + leagues), `sendPlayerPoolHello` (the "I joined" message to the LOs), `leavePlayerPool`, `setPoolMember` (hide / owner note); each returns the RPC's `{ ok, reason }`
- `teams.ts` - Team CRUD.
- `resolveTiebreaker.ts` - **Record a tiebreaker's winner** — `resolveTiebreakerRecord`: stamps `winning_team_id` + `resolved_at`, only on an unresolved record (idempotent). Replaces the three-game overwrite.
- `tiebreakerLineups.ts` - **Tiebreak lineup writes** — `setTiebreakSlot`, `lockTiebreakLineup` (copies the order onto the tiebreak `match_games` rows, THEN locks), `unlockTiebreakLineup`. Never touches `match_lineups`.
- `tiebreakers.ts` - **Create the tiebreak record on a tie** — `createTiebreakerRecord`: tiebreaker + one EMPTY lineup per side (Ed: the order starts blank; each team picks from the match lineup). Idempotent via the tables' UNIQUE keys; never wipes an order already chosen. Replaces unlocking the match lineups.
- `venues.ts` - Venue CRUD.
- `__tests__/sendMessage.timeout.test.ts` - Timeout-wrapper test for the sendMessage mutation (Unit 16 bounded-send).

#### Hooks (`/hooks/`) - React Query Hooks
*React-specific wrappers combining queries with useQuery/useMutation*

- `useNavFavorites.ts` - **Menu favorites** — reads `nav_favorites` off the cached member and saves the whole list on each star tap; optimistic (star flips instantly, rolls back + toast on error). Tested in `useNavFavorites.test.tsx`.
- `useCurrentMember.ts` - **✅ Current member hook** (replaces old version, 30min cache)
- `useInstallApp.ts` - **PWA install capability** — captures the Android/desktop-Chrome `beforeinstallprompt` at **module scope** via `startInstallCapture()` (called from `main.tsx` at boot, since the event fires early + is single-use), detects iOS + already-installed (standalone), and exposes `{ isStandalone, canPromptInstall, platform, promptInstall }` via a subscribe/re-render. Backs `InstallAppCard`. Tested in `useInstallApp.test.ts`.
- `usePendingInvites.ts` - **✅ Pending invites hook** (fetches placeholder player invites via get_my_pending_invites RPC)
- `useInviteStatuses.ts` (+ `.test.ts`) - **✅ Invite statuses hook** (batch fetch invite statuses for PP cards in TeamEditorModal); `latestInviteStatusByMember` keeps a declined invite declined and marks only pending invites expired
- `useTeamJoinView.ts` - **Onboarding cascade (Unit 2)** — TanStack hook backing `/join/:token`; loads the public join view (team + spots + caller's request state) via `getTeamJoinView`. Disabled until a token is present; 30s staleTime.
- `useSubmitJoinRequest.ts` - **Onboarding cascade (Unit 3)** — mutation hook filing a join request via `submitJoinRequest`; refreshes every join read on success (the page flips to "waiting", My Teams shows the Waiting card).
- `usePlayerPool.ts` - **Player Pool** — query hooks (`useOrganizationPlayerPool`, `usePlayerPoolMembers`, `usePlayerPoolSearch` (2+ chars), `usePublicPlayerPool`) + write hooks (`useSetPlayerPoolOpen`, `useJoinPlayerPool`, `useLeavePlayerPool`, `useSetPoolMember`); every write invalidates `queryKeys.playerPool.all` so no page shows a stale pool
- `usePlayerCurrentTeams.ts` - `usePlayerCurrentTeams(memberId, enabled)`; key under `queryKeys.teams.all` so roster changes refresh it.
- `usePlayerPool.test.tsx` - `usePublicPlayerPool` keeps a separate cached copy per signed-in person (the page carries their own "in the pool" status)
- `useApproveJoinRequest.ts` - **Onboarding cascade (Unit 4)** — mutation hook for the approver's Add/Replace/Decline via `approveJoinRequest`; invalidates the join-cascade queries + team rosters on success.
- `useTeamJoinRequests.ts` - **Onboarding cascade (Unit 5)** — query hook for the approver's pending-request feed via `getJoinRequestsForApprover` (captain = his team, LO = all org teams).
- `useJoinRequestPins.ts` - Which chats Messages pins as "Join request": my DMs with people whose request waits on me.
- `useTeamPlaceholders.ts` - **Onboarding cascade (Unit 5)** — lazily loads a team's claimable placeholders (+ record flag) for the Replace picker via `getTeamPlaceholdersForClaim`.
- `usePendingJoinRequestCount.ts` - **Onboarding cascade (Unit 6, the doorbell)** — derives the pending-request count from the shared approver feed; drives the drawer/sidebar "Join requests (N)" link + the My Teams bottom-tab badge. 0 for non-approvers.
- `useApprovedJoinRequests.ts` - **Onboarding cascade (Unit 3 notify)** — `useApprovedJoinRequests` polls the caller's approved-but-unacknowledged joins; `useAcknowledgeJoinRequest` stamps one so the "you're in" popup shows once.
- `useMyJoinRequests.ts` - `useMyJoinRequests` (refreshes every minute) and `useResolveMyJoinRequest` (cancel a waiting request / dismiss a turned-down one).
- `useTeamJoinDistribution.ts` - **Onboarding cascade** — `useTeamJoinToken` (read share token), `useRotateTeamJoinToken` (leak rotation), `useLeagueTeamsForOnboarding` (LO per-league not-yet-registered captains + link list; was `useOrgTeamsForOnboarding`, re-scoped org→league 2026-06-06).
- `useUserProfile.ts` - **✅ User profile hook** (full member data + role utilities)
- `useOperatorId.ts` - **✅ Operator ID hook** (operator lookup with caching)
- `useMatchPhase.ts` - **✅ Match-phase status query** (minimal id/status/started_at slice; staleTime: 0; foreground 7s polling while status='scheduled' as Defense 7 backstop for dropped realtime). Distinct cache key from `useMatchById` — see file header for rationale.
- `useMyMatchSurfaces.ts` - **✅ My Match aggregate hook (Unit 2)** — single contract for the bottom-nav tab + drawer section + sidebar entry. Owns the team-scoped detection query + a status-change-guarded `matches` realtime channel; exports pure resolvers (four-tier ladder, multi-live tiebreak, drawer labeling). Returns `{tier, destinationMatchId, showLiveDot, drawerItems, isHydrating, isError}`.
- `__tests__/useMyMatchSurfaces.test.tsx` - Tests for the My Match pure resolvers (tiers/tiebreak/drawer labels) + hook wiring (no-member posture, live resolution, no-teams short-circuit, error fallback).
- `useAnnouncementMutations.ts` - Announcement-channel mutation hooks.
- `useCaptainTeamsMissingChat.ts` - Detects captain teams that don't have an auto-managed team chat yet; drives the `CreateTeamChatPrompt` banner.
- `useCaptainReupPrompt.ts` - Query hook: which of the current captain's teams still need a re-up answer. Its modal syncer is `components/reup/CaptainReupSyncer.tsx` (mounted in App.tsx).
- `useChampionshipDateMutations.ts` - Championship-date CRUD hooks.
- `useConversationMutations.ts` - Conversation create/archive/leave mutation hooks.
- `useConversationQueries.ts` - Conversation list/detail query hooks.
- `useFeatsStats.ts` - Feats-of-excellence stats hook.
- `useHandicaps.ts` - Handicap-fetch hooks.
- `useIsWizard2League.ts` - Returns whether a league was created via Wizard V2 (drives some routing decisions).
- `useLeagueMutations.ts` - League CRUD hooks.
- `useLeagues.ts` - League query hooks.
- `useLeagueVenueMutations.ts` - League↔venue linking hooks.
- `useMatches.ts` - Match query hooks.
- `useMatchTiebreaker.ts` - Tiebreak record query hook (live: staleTime 0, refetch on mount/reconnect).
- `useGameConfirmations.ts` - **Many-eyes Layer-2 / Unit 3.** Query hook that OWNS the `game_confirmations` fetch for a match (live fresh-data config); `useMatchScoring` consumes it and wires the realtime invalidation. Phase 2/3 read the rows.
- `useMatchLineupMutations.ts` - Match-lineup CRUD hooks.
- `useMatchMutations.ts` - Match-state mutation hooks.
- `useLmsEntryMutations.ts` - **`useSetMatchLmsEntered`** — sets/clears `matches.lms_entered_at`, the marker for "this match's results are already hand-typed into CSI/FargoRate LMS." Optimistic: writes the new value into every cache holding the match (single-match detail + its sub-keys, and the nested `WeekSchedule[]` season-schedule lists) so the tick survives navigating straight to the next match, then reconciles `onSettled`. Rolls back on failure.
- `useMemberMutations.ts` - Member CRUD hooks.
- `useMemberSearch.ts` - Member-search hook (debounced).
- `usePlayerSearch.ts` - Player Picker search hook (cached under playerPool, so pool changes refresh it)
- `useMessageComposerStatus.ts` - Tracks composer state (sending / failed / idle) for inline feedback.
- `useMessageMutations.ts` - Message send/edit/delete hooks.
- `useMessages.ts` - Message query hooks.
- `useMessagingRealtime.ts` - Supabase realtime subscription for the messages channels.
- `useOperatorBlackoutPreferenceMutations.ts` - Blackout-preference CRUD hooks.
- `useOperatorProfile.ts` - Operator profile query hook.
- `useOperatorStats.ts` - Operator-dashboard stats hook.
- `useOrganizationInvites.ts` - Org-invite query hooks.
- `useOrganizationMutations.ts` - Org CRUD hooks.
- `useOrganizations.ts` - Org list/detail hooks.
- `useOrganizationStaff.ts` - Org-staff query hook.
- `useOrganizationStaffMutations.ts` - Org-staff invite/remove hooks.
- `usePermissions.ts` - **Designations Phase 1 (slice 1)** — React entry to the check layer. Wires the current member's live staff grants into the pure `can(action, scope)` rules; exposes `can`, `hasOperatorAccess`, `grants`. UI affordances only (A6) — never the authority (A7).
- `usePlayerHandicaps.ts` - Per-player handicap query hook.
- `usePlayerTeamCount.ts` - Returns a player's team count for the current scope.
- `usePlayoffConfigurations.ts` - Playoff config query hooks.
- `usePreferenceMutations.ts` - Preference CRUD hooks.
- `usePreferences.ts` - Preference query hooks (resolved + raw).
- `useReportMutations.ts` - User-report CRUD hooks.
- `useReportQueries.ts` - User-report query hooks.
- `useResolvedLeaguePrefs.ts` - Resolved-preference reader (the single shared resolver for org→league→season inheritance).
- `useScheduleMutations.ts` - Schedule CRUD hooks.
- `useSeasonMutations.ts` - Season CRUD hooks.
- `useSeasons.ts` - Season query hooks.
- `useStandings.ts` - Standings query hook.
- `useTeamMutations.ts` - Team CRUD hooks.
- `useTeams.ts` - Team query hooks.
- `useTeamStats.ts` - Per-team stats hook.
- `useTopShooters.ts` - Top-shooters stats hook.
- `useVenueMutations.ts` - Venue CRUD hooks.
- `useVenues.ts` - Venue list/detail hooks.
- `index.ts` - Central export point for all hooks
- `__tests__/computePhaseRefetchInterval.test.ts` - Tests for the phase-refetch interval helper.

**Migration Status**: Phase 1 Complete (foundation), Phase 2 Next (migrate member/user data)

---

### 🧙 Wizards (`/wizards/`)

Multi-step setup flows backed by the shared WizardFlowShell scaffold. Each wizard family owns its config, types, mutation hook, and one folder per step. The `_flowContext` slot on `formData` carries cross-step state (orgId, leagueId, etc.) without prop-drilling.

#### League Wizard V2 (`/wizards/league-v2/`)
The current LO league-creation flow (replaces the legacy wizard). Modular axes (handicap / scoring / threshold / mechanism) each have their own step. The TestedPreset → ad-hoc path is decided by `comboCoherence.ts`.

- `LeagueWizardV2Page.tsx` - Top-level page that mounts the flow + handles route params.
- `LeagueCreatedScreen.tsx` - Success screen rendered after league insert completes.
- `leagueWizardConfig.ts` - Step list, navigation rules, validators per step.
- `leagueWizardTypes.ts` - Form-data types + per-step input/output shapes.
- `leagueWizardHelpers.ts` - Shared helpers (formatting, name derivation).
- `comboCoherence.ts` - **Modular-axis coherence checker** — decides whether the current axis selections match a TestedPreset or are an ad-hoc combo; gates the review step's warning copy.
- `presetMappings.ts` - Maps `handicap_type` to default values for every downstream axis (rating / scoring / threshold).
- `useCreateLeagueV2.ts` - Mutation hook performing the actual league insert (atomic via RPC).
- `useFlowStageDetection.ts` - Detects where in the flow the user dropped out so resume works.
- `useFlowStageHandlers.ts` - Per-step submit handlers.
- `steps/LeagueIntroStep.tsx` - Welcome / overview step.
- `steps/GameTypeStep.tsx` - 8-ball / 9-ball / 10-ball / scotch doubles picker.
- `steps/LeagueFormatStep.tsx` + `leagueFormatOptions.ts` - Format chooser (singles / doubles / team).
- `steps/LineupSizeStep.tsx` - Lineup geometry (3v3 / 4v4 / 5v5 / etc.).
- `steps/RosterSizeStep.tsx` - Roster max.
- `steps/HandicapSystemStep.tsx` - `handicap_type` picker (BCA / Fargo / APA / off).
- `steps/MechanismStep.tsx` - Threshold mechanism axis (extra_games / start_points / race_length_adjustment / none).
- `steps/PointsCalculatorStep.tsx` - Points-calculator axis picker (linear_above_threshold / accumulate_with_milestone_jumps / accumulated_per_game / custom).
- `steps/ThresholdSourceStep.tsx` - Threshold-chart source axis (chart-by-id vs ad-hoc).
- `steps/thresholdSourceClassifier.ts` - `classifyThresholdSource`: which threshold source the wizard answers imply (tested preset / Fargo / manual). Drives the step's copy.
- `steps/PairingFormatStep.tsx` - Round-robin / Swiss / etc.
- `steps/MatchFormatStep.tsx` - Match-format details (races, games-to-win).
- `steps/WinConditionStep.tsx` - Win-condition axis.
- `steps/QualifierStep.tsx` - Qualifier rules (if any).
- `steps/StandingsSortStep.tsx` - Standings sort priorities.
- `steps/TiebreakerStep.tsx` - Tiebreaker rule picker.
- `steps/StartDateStep.tsx` - League start date.
- `steps/ReviewStep.tsx` - Final review + create button (shows preset-vs-ad-hoc copy from `comboCoherence`).
- `__tests__/comboCoherence.test.ts`, `presetMappings.test.ts`, `ThresholdSourceStep.test.tsx`, `useCreateLeagueV2.contract.test.ts` - Coverage for the wizard's load-bearing pieces.

#### Season Wizard V2 (`/wizards/season-v2/`)
Season-creation flow. Less branchy than the league wizard.

- `seasonWizardConfig.ts` - Step list + validators.
- `seasonWizardTypes.ts` - Form-data shape.
- `useCreateSeasonV2.ts` - Season-insert mutation hook.
- `playoffPresetMappings.ts` - Maps playoff format to default playoff-config values.
- `steps/SeasonIntroStep.tsx`, `steps/SeasonStartDateStep.tsx`, `steps/SeasonLengthStep.tsx`, `steps/PlayoffFormatStep.tsx` + `playoffFormatOptions.ts`, `steps/PlayoffWeeksStep.tsx` - The five season-wizard steps.

#### Schedule Wizard V2 (`/wizards/schedule-v2/`)
Round-robin / Swiss / custom schedule generation.

- `ScheduleWizardStep.tsx` - Single-step shell that orchestrates the schedule generator.
- `scheduleWizardConfig.ts`, `scheduleWizardTypes.ts` - Config + types.
- `useExistingWeeks.ts` - Loads existing scheduled weeks for replay/append flows.
- `useSaveScheduleV2.ts` - Save-mutation hook for the generated schedule.
- `ChampionshipStep.tsx` - Optional championship-date step.

#### Matchups Wizard V2 (`/wizards/matchups-v2/`)
Per-match position assignment within a season.

- `matchupsWizardConfig.ts`, `matchupsWizardTypes.ts` - Config + types.
- `steps/PositionsStep.tsx`, `steps/ReviewStep.tsx` - The two matchups-wizard steps.

#### Teams Wizard V2 (`/wizards/teams-v2/`)
Captain + team setup flow.

- `teamsWizardConfig.ts`, `teamsWizardTypes.ts` - Config + types.
- `useSaveTeamsV2.ts` - Save-mutation hook.
- `steps/CaptainsTeamsStep.tsx` - Captain → team mapping step.
- `steps/VenueSelectionStep.tsx` - Per-team venue picker.

#### Next-Season Wizard (`/wizards/next-season/`) — **draft PR #120**
*Fast-track wizard for cloning the previous season's setup. Currently on the `feat/new-season-from-previous` branch; the directory exists on disk pending merge.*

- `useNextSeasonFlowHandlers.ts` - Per-step handlers reusing existing wizard scaffold steps.
- `useNextSeasonStageDetection.ts` - Resume-from-stage detection.

---

### 📊 Data & Constants

#### Wizard Step Definitions (`/data/`)
- `seasonWizardSteps.tsx` - Season wizard steps
- `mockVenues.ts` - Mock venue data

#### Official Rulebook Data (`/officalBCARulebook/`)
Source and cleaned data for the Rules Reader feature. Note the legacy folder-name typo ("offical") — kept as-is to avoid a cross-cutting rename.
- `bca_rules_sections.json` - **LEGACY** raw PDF-to-text dump (no longer read at runtime; kept until post-launch cleanup)
- `BCA Rules Figure 2-1.png` - **LEGACY** figure asset (not rendered in v1; retained for a future figures pass)
- `cleaned/index.ts` - Edition metadata + games list + `(game, ruleId)` → ref `idMap` (auto-generated)
- `cleaned/8-ball.ts` through `cleaned/scotch-doubles.ts` - Per-game `Rule[]` modules (auto-generated, 9 files total, 135 rules)

#### Matchup Tables (`/data/matchupTables/`)

Pre-calculated round-robin schedules (19 files)

- `4-team.ts`, `6-team.ts`, `8-team.ts`, `10-team.ts`
- `12-team.ts`, `14-team.ts`, `16-team.ts`, `18-team.ts`
- `20-team.ts`, `22-team.ts`, `24-team.ts`, `26-team.ts`
- `28-team.ts`, `30-team.ts`, `32-team.ts`, `34-team.ts`
- `36-team.ts`, `38-team.ts`, `40-team.ts`
- `thirtyEightTeamSchedule.ts` - 38-team schedule variant
- `index.ts` - Exports

#### Info Content (`/constants/infoContent/`)

Help/info content for features

- `seasonWizardInfoContent.tsx` - Season wizard help
- `operatorApplicationInfoContent.tsx` - Operator app help
- `profileInfoContent.tsx` - Profile help

#### Other Constants (`/constants/`)
- `states.ts` - US states list
- `scheduleConflicts.ts` - Schedule conflict definitions

---

### 📐 Types (`/types/`)

TypeScript type definitions - **Single source of truth for all types**

- `index.ts` - **Central export point** for all types (import from `@/types`)
- `league.ts` - League types
- `season.ts` - Season types
- `team.ts` - Team types
- `member.ts` - Member types
- `operator.ts` - Operator types
- `tournament.ts` - Tournament types
- `venue.ts` - Venue types
- `schedule.ts` - **Match and schedule types** (Match, MatchWithDetails, MatchStatus, TeamSchedulePosition)
- `scheduleReview.ts` - Schedule review types
- `match.ts` - Match scoring and game types
- `systemOverrides.ts` - **Per-league dial overrides** (JSONB shape stored as `leagues.system_overrides`; Fargo + BCA dial names)

**Type Organization Best Practice**: All duplicate type definitions have been consolidated into this folder. Always import from `@/types` for consistency.

---

### 🎯 Systems (`/systems/`) **NEW — Modular handicap/scoring substrate**

Preset modules implementing the `SystemModule` interface. Each shipped preset owns its rating, scoring, and threshold behavior. The resolver maps `handicap_type` string → module. See `docs/archive/plans/2026-04-18-001-refactor-modular-handicap-scoring-systems-plan.md`.

- `types.ts` - **SystemModule interface** + mechanism-discriminated threshold union (ExtraGamesThreshold | StartPointsThreshold | RaceLengthThreshold) + supporting types (Phase 1 Unit 1.3)
- `resolver.ts` - **Module resolver** — `pickModule(handicap_type)` routes to bca3v3 / bca5v5 / fargo5v5; `resolveSystem(prefs, overrides)` delegates to buildSystemFromPreferences for full-preference resolution (Phase 5 Unit 5.1)
- `buildSystemFromPreferences.ts` - **Runtime resolver** (Phase 5 Unit 5.1; updated Phase 2 Unit 2.2) — produces a SystemModule from a `ResolvedSystemConfig`. Fast-paths to one of the three shipped presets when prefs match exactly (matchPreset checks `points_calculator` axis: bca3v3=`linear_above_threshold`, bca5v5=`accumulate_with_milestone_jumps`, fargo5v5=`accumulated_per_game`); otherwise builds an ad-hoc module dispatching rating/scoring/threshold sections on the resolved axes. `pickScoring` dispatches by calculator name; aggregate calculators stub through legacy paths until Phase 5 Unit 5.5
- `bca3v3.ts` - **BCA 3v3 module** — wraps the existing get3v3GamesNeeded chart
- `bca5v5.ts` - **BCA 5v5 module** — wraps the existing get5v5GamesNeeded chart
- `fargo5v5.ts` - **Fargo 5v5 module** — real math (Phase 3 Unit 10): rating validation (100-850 integer), start-points formula from `docs/research/fargorate-formula.md`, points→games-won match-result cascade
- `__tests__/resolver.test.ts` - Resolver routing tests (15 cases including unmapped fallback)
- `__tests__/buildSystemFromPreferences.test.ts` - **Runtime resolver tests** (Phase 5 Unit 5.1; updated Phase 2 Unit 2.2 for new `points_calculator` value space) — preset fast-path equivalence + ad-hoc combos (28 cases): teamFormat derivation, rating/scoring/threshold dispatch, mechanism dispatch (extra_games / start_points / race_length_adjustment / none), graceful fallback for not-yet-wired layers
- `__tests__/buildSystemFromPreferences.liveHandicap.test.ts` - **The live part of the resolver** (U8 mutation gaps) — a league matches a preset only when all five defining settings match; "none" in either handicap setting means no handicap
- `__tests__/off_preset_combos.test.ts` - **Off-preset integration tests** (Phase 8 Unit 8.1) — exercises non-Tested-Preset combos through the full pipeline (buildSystemFromPreferences + computeMatchRunningTotals): 4v4+Fargo+games-won (linear_above_threshold), 5v5+percentage+10-7, 3v3+Fargo+games-won, and `points_calculator: null`. Locks the LOCKED tie-band invariant across off-preset handicap-system swaps
- `__tests__/fargo5v5.test.ts` - **Fargo math tests** (Phase 3 Unit 10) — validates against 1 real-match test case (56 start-points ±1) + 34 synthetic cases covering rating validation, start-points formula, scoring cascade, override behavior

#### Points Calculators (`/systems/calculators/`) — Phase 1 Unit 1.1

Calculator-as-type-with-params registry. Each shipped points formula implements `PointsCalculator<P>` and registers itself by name. The runtime is parameter-blind: it looks up a calculator by name (read from `preferences.points_calculator` / `match.system_snapshot.points_calculator`), feeds the right input shape, gets a points number back. Mirrors the `threshold_charts` shape pattern.

- `types.ts` - **PointsCalculator interface** — discriminated union by `kind: 'aggregate' | 'per_game'`. Aggregate calculators take `(gamesWon, thresholds, params)`. Per-game calculators take `(games, teamId, params)`. Includes `ScoringPopupFieldSpec` for the per-game UI's calculator-driven fields.
- `index.ts` - **Registry** — `registerCalculator(calc)`, `getCalculator(name)`, `listCalculators()`. Empty in Unit 1.1; populated by Units 1.2–1.4. `getCalculator(null|undefined|unknown)` returns null (graceful-degradation).
- `__tests__/registry.test.ts` - **Registry smoke tests** (18 cases) — empty-registry behavior, lookup, registration, duplicate-rejection, discriminated-union narrowing for both kinds, scoringPopupFields adapts to params, paramSchema validates.
- `linear_above_threshold.ts` - **`linear_above_threshold` calculator** (Phase 1 Unit 1.2) — three-band formula (above-win / tie-band / below-tie). Tested Preset value: BCA 3v3 default (multiplier=1). The TIE-BAND RULE is a locked invariant: tie-band always 0, multiplier never moves it off zero. Per-game tiebreaker filtering is the caller's responsibility (calculator is aggregate-input). `src/types/match.ts:calculatePoints` is a deprecation shim that delegates here.
- `__tests__/linear_above_threshold.test.ts` - **Three-band formula tests** (45 cases) — supplement worked-examples table reproduced exactly, no-tie-possible variant, multiplier scaling, tie-band invariant under varying multipliers (locked tests fail loudly if a refactor moves the tie band off zero), defensive behavior on null thresholds + malformed params, characterization equivalence with legacy `calculatePoints`.
- `accumulate_with_milestone_jumps.ts` - **`accumulate_with_milestone_jumps` calculator** (Phase 1 Unit 1.3) — monotonic with two stepped jumps. Tested Preset value: BCA 5v5 default (`per_game_increment: 0.1, milestone_percent: 0.7, milestone_jump_value: 1.5, win_threshold_jump_value: 3.0`). No tie-band rule — formula always non-decreasing. `src/types/match.ts:calculateBCAPoints` is a deprecation shim that delegates here.
- `__tests__/accumulate_with_milestone_jumps.test.ts` - **Milestone-jumps formula tests** (34 cases) — supplement worked-examples reproduced exactly (W=13: 14→3.1, 13→3.0, 9→1.5, 8→0.8), milestone target rounding (Math.round semantics), custom params, monotonicity invariant across the full range, edge cases (W=1, per_game_increment=0), defensive behavior, characterization equivalence.
- `accumulated_per_game.ts` - **`accumulated_per_game` calculator** (Phase 1 Unit 1.4) — per-game accumulation with the per-side fixed-or-counter pattern. Each side independently configurable: `{kind: 'fixed', points: number}` OR `{kind: 'counter', min, max, label}`. Tested Preset value: Fargo 10-7 (winner=fixed-10, loser=counter-0-7 "Balls pocketed"). Per-game `scoringPopupFields` adapts to the params. Counter values clamped to [min, max]; null score → min fallback. Tiebreaker filtering is the caller's responsibility.
- `__tests__/accumulated_per_game.test.ts` - **Per-game accumulation tests** (31 cases) — Fargo 10-7 default with mixed game outcomes, counter clamping (above max, below min, null, NaN), winner=counter forward-extension, both-sides-fixed configs, both-sides-counter LO-driven scoring, game filtering (skip null winner, do NOT internally filter tiebreakers), defensive behavior, characterization equivalence with legacy fargo5v5 per-game accumulation.
- `__tests__/off_preset_combinations.test.ts` - **Off-preset combination tests** (15 cases, supplement Section 8.2 mandate) — all three calculators exercised at lineup geometries other than their Tested Preset's lineup (linear at 4v4/5v5/6v6, milestone-jumps at 3v3/6v6, accumulated_per_game at 3v3/4v4 with custom 15/X scoring). Plus `registerTestedPresetCalculators()` registration verification (idempotent). Plus a "same league, three calculators" cross-test proving lineup is independent of calculator choice.
- `resolveParams.ts` - Parameter resolution helper — merges calculator params from preferences with overrides/defaults so callers get a fully-shaped params object regardless of which fields the LO actually configured.
- `__tests__/types.contract.test.ts` - **Contract tests** locking the `PointsCalculator<P>` discriminated-union shape — every shipped calculator must conform to either `kind: 'aggregate'` or `kind: 'per_game'` with the matching input signature.
- `__tests__/displayHints.test.ts` - Tests for calculator-driven display hints (scoring popup field shapes) used by the per-game UI to render the right inputs for the active calculator.

---

### 📰 What's New (`/whatsNew/`)

The player-facing release notes. Waiting notes are one file per PR (never conflict); `npm version` stamps them into `releases.ts` automatically. Plan: `docs/plans/2026-11-01-001-fix-whats-new-zero-step-release-plan.md`.

- `releases.ts` — every shipped release (history) plus the `unreleased` block, whose entries come from the note files; the stamp inserts below its STAMP marker.
- `pendingNotes.ts` — reads `notes/*.json` (one note or an array per file) into the `unreleased` block, in file-name order.
- `notes/README.md` — the note-file format; one `.json` per user-facing PR, named after the branch.
- `releaseSelectors.ts` — pure lookups: grouping by kind, which release is current, what the New marker compares against.
- `WhatsNewPage.tsx` — `/whats-new` and `/whats-new/:version`.
- `useWhatsNewSeen.ts` / `useShowWhatsNewAfterUpdate.ts` — the New marker and the after-update prompt.
- `__tests__/stampWhatsNew.test.ts` — runs the real stamp on a copy of the real `releases.ts`: notes folded in, files removed, still valid TS, quiet success with no notes / already stamped, CRLF kept.
- `__tests__/checkWhatsNew.test.ts` — the PR check: note file / `[no-changelog]` / release PR pass; nothing fails.
- `__tests__/pendingNotes.test.ts` — every waiting note file is well formed.
- `__tests__/releaseSelectors.test.ts`, `__tests__/whatsNewAfterUpdate.test.tsx` — selector rules and the after-update prompt.

### 📖 Glossary (`/glossary/`) **NEW — Operator-facing term registry**

Single source of truth for operator help terminology. Slug-keyed TS module registry; entries carry canonical name + aliases + short def + long def (rich content) + L1 anchor + related slugs. Consumed by `GlossaryInfoButton`, the Learn-hub Glossary page, and the `pnpm glossary:verify` drift audit. See `docs/plans/2026-05-28-001-feat-operator-help-system-phase-1-plan.md` Unit 1.

- `types.ts` — `GlossaryEntry` and `L1Anchor` schema. **R4 contract**: every entry has slug, canonicalName, aliases, shortDef (string, ≤2 sentences), longDef (`React.ReactNode`), `l1_anchor`, related.
- `index.tsx` — registry merge across per-domain entry files. Exports `GlossarySlug` union (compile-time enforced), `getGlossaryEntry(slug)`, `getAllGlossaryEntries()`, `searchGlossary(query)` (substring on canonical + aliases), `useGlossarySearch` hook, `glossaryToInfoButtonProps(slug)` helper.
- `entries/handicap.tsx` — handicap-related entries (15 terms): fargorate, handicap, handicap-system, handicap-mechanism, points/percentage/no-handicap, extra-games, start-points, race-length-adjustment, threshold + chart, calibrated, manual-entry, rating.
- `entries/general.tsx` — cross-cutting entries (27 terms): keystone containers (league, season, matchup, match, game, pairing), game types (8/9/10-ball), teams/roster (lineup, lineup-size, roster, roster-size, substitute, anonymous-sub, double-duty, captain, scorekeeper, lineup-lock, racker, breaker), tiebreakers (tiebreaker, extra-round, single-short-race, accept-tie, manual-tiebreaker), start-date, qualifier (with descriptor + division-descriptor aliases).
- `entries/scoring.tsx` — scoring entries (8 terms): win-condition, points-calculator, linear-above-threshold, accumulate-with-milestone-jumps, accumulated-per-game, win-threshold, tie-threshold, multiplier.
- `entries/match-format.tsx` — match-format entries (9 terms): match-format, round-robin, single-round-robin, double-round-robin, individual-races, pairing-format, single-rack, race-to-n, race.
- `entries/standings.tsx` — standings entries (5 terms): standings, standings-sort, match-wins, total-points, total-games-won.
- `__tests__/glossary.test.ts` — schema completeness, slug uniqueness, alias collisions, related-dial integrity, search behavior.

---

### 🔒 Validation (`/schemas/`)

Zod validation schemas

- `leagueOperatorSchema.ts` - League operator validation
- `playerSchema.ts` - Player validation

---

### 📡 Real-time (`/realtime/`)

Supabase real-time subscription hooks for live data updates

- `useTiebreakerRealtime.ts` - **Own channel for a tiebreak record** (`match_tiebreaker_lineups` by tiebreaker_id + `match_tiebreakers` by id) so one side's picks/lock reach the other phone; refetches on (re)subscribe. Separate so the main match channel never rebuilds when the record appears.
- `useMatchRealtime.ts` - Unified real-time subscription for the whole match flow (matches/lineups/games); surfaces connection status + fires a catch-up refetch on re-subscribe after a drop
- `useConnectionHealth.ts` - Classifies realtime trouble into actionable health (realtime-down vs offline) via one cheap reachability probe; drives the degraded polling fallback cadence
- `useConnectionHealth.test.ts` - Tests for classifyHealth + computeDegradedPollInterval + the useConnectionHealth probe/online-offline behavior
- `useMatchLineupsRealtime.ts` - Real-time subscription for match lineups (lineup status changes, lock/unlock events)
- `useHiddenRelease.ts` - `useHiddenRelease(afterMs)` + `HIDDEN_RELEASE_MS` (2 min): true once the tab has been hidden that long, false the moment it is visible. Shared by the Game Room channel and the race channel so a hidden phone holds no socket (moved out of `useRoomRealtime` in Room Race Unit 6)
- `useHiddenRelease.test.ts` - Hidden past the window → released, visible → reset; a short hide never counts; mounting hidden starts the clock

---

### 🧭 Navigation (`/navigation/`)

- `NavBar.tsx` - Main navigation bar
- `OperatorNavBar.tsx` - Operator navigation
- `NavRoutes.tsx` - Route definitions. GATED (non-prod) routes: `tools/calc`, `rooms`, `rooms/join/:joinToken`, `rooms/:roomId` — each wrapped in `NonProdGate`
- `roomsGate.test.tsx` - **Game Room / Unit 7** — pins that the room and its doors hide TOGETHER: every `rooms/**` route element is `NonProdGate` (walks `router.routes`); the gate renders off production and redirects home on it; the menu’s Rooms door is deliberately NOT on this branch — once the menu PR (#311) is on main it becomes one gated entry in `navEntries.ts`; staying out of the drawer/sidebar files keeps the two PRs conflict-free; signed out, `/rooms/join/x` → `/login?redirect=…` (the QR funnel)
- `NavRoutes.test.tsx` - Guard: every page a member reaches from the nav or Profile (What's New, Rules, Pricing, Become LO, …) renders inside `MemberLayout`, so it keeps the sidebar / tab bar
- `scheduleRename.test.tsx` - The dates page lives at `.../schedule`, and the old `.../manage-schedule` address redirects there keeping league + season (redirect pulled from the real router)

---

### 🌐 Context (`/context/`)

React context providers

- `UserContext.ts` - User context definition
- `UserProvider.tsx` - User context provider
- `useUser.ts` - User context hook

---

### 🔧 Library (`/lib/`)

- `utils.ts` - General utility functions (shadcn/ui utilities)
- `oneOffAuthClient.ts` - A Supabase client that never stores a session: Device Handoff and the invite decline use it so they never change who is signed in on the device.
- `toast.ts` - The app's toast messages (import `toast` from here, not sonner): errors stay until closed, show their code and have a Copy button that copies a report for us
- `toast.test.ts` - Errors stay + show the code; Copy copies code/message/detail/page/time/version and keeps the message open; other toasts pass through
- `errorCodes.ts` - Every error code (INV-01...) with a note on what failed and what to check; each code used at one place

---

### 📦 Assets (`/assets/`)

Images, logos, and other static assets

*(Directory exists - inventory needed)*

---

## 📚 Reference Code

> **Location**: `/reference-code/`
> **Purpose**: Example code, prototypes, or reference implementations

*(Directory exists - inventory needed)*

---

## 🏗️ Build & Distribution

### Build Output (`/dist/`)

Generated build files (not in git)

### Database Schema Exports (`/database-schema/`)

Database schema exports or documentation

*(Directory exists - inventory needed)*

### Public Assets (`/public/`)

Static assets served at root

*(Directory exists - inventory needed)*

### Supabase Config (`/supabase/`)

Supabase local configuration and migrations

| File | Purpose |
|------|---------|
| `supabase/config.toml` | Supabase local configuration (local email goes to Mailpit; the commented `[auth.email.smtp]` block shows the production MXroute settings, which live in the hosted dashboard) |
| `supabase/templates/magic_link.html` | Sign-in code email (`{{ .Token }}`), used for passwordless sign-in; production pastes it into the dashboard Magic Link template |
| `supabase/templates/confirmation.html` | New-user welcome email carrying BOTH the code (passwordless) and the `/confirm` link (password Register); production pastes it into the dashboard Confirm signup template |
| `supabase/functions/_shared/mailConfig.ts` | App-email settings from function secrets (`SMTP_HOST/PORT/USER/PASS`, port 465 TLS by default) + `escapeHtml` for user text; no Deno imports so vitest tests it (`src/__tests__/unit/mailConfig.test.ts`) |
| `supabase/functions/_shared/cors.ts` | CORS headers for functions the app calls with `supabase.functions.invoke`: allows every header supabase-js sends (incl. `x-client-info`, `apikey`), or the browser blocks the call | Used by send-invite |
| `supabase/functions/_shared/inviteToken.ts` | Finds or makes the invite token send-invite emails; a reused one gets the current team, inviter and a fresh 7-day expiry | Used by send-invite |
| `supabase/functions/_shared/inviteLink.ts` | Builds the invite email link (claim page + one-time sign-in key) and refuses links to anything but our own sites | Used by send-invite |
| `supabase/functions/_shared/inviteEmail.ts` | The invite email's subject + HTML: team invite ("(captain) invited you to (team)") or, with no team, organization invite ("invited you to play with (org)", Player Pool). Tested in `src/__tests__/unit/inviteEmail.test.ts`. |
| `supabase/functions/_shared/inviteOrganization.ts` | The organization a no-team invite is for: the placeholder's own, else its team's. Tested in `src/__tests__/database/inviteFromAnywhere.db.test.ts`. |
| `supabase/functions/_shared/sendMail.ts` | Sends one email through the MXroute mailbox via `npm:nodemailer`; never throws (returns `sent:false` + error). Used by `send-invite` and `send-test-email`; setup in `docs/ops/mxroute-app-email.md` |
| `supabase/migrations/20251218000000_venue_table_counts_optional.sql` | Fix venue total_tables computed column for array columns |
| `supabase/migrations/20260419000000_rules_page_events.sql` | `rules_page_events` table + RLS (anon INSERT, developer-only SELECT) |
| `supabase/migrations/20260419120000_house_rules.sql` | `house_rules` table, `house_rules_with_scope_name` view, `can_write_house_rule_org` SECURITY DEFINER, RLS policies |
| `supabase/migrations/20260420120000_leagues_ignore_org_house_rules.sql` | `leagues.ignore_org_house_rules` column for per-league pure-CSI opt-out |
| `database/dev_bootstrap_lo.sql` | DEV-ONLY: given an email, upserts member + org (owner via trigger) + one empty league. Paste into Studio. |
| `database/dev_bootstrap_full.sql` | DEV-ONLY: full fixture — org + venue + league + active 12-week season + 4 teams with 5-player rosters + full round-robin schedule. Paste into Studio. |
| `database/dev_seed_full.sql` | **DEV-ONLY: canonical full test environment (post-modular).** 4 logins (all captains, password "password"), Tester Org + venue, ~100 placeholders with random handicaps (3v3/5v5/fargo), and 3 leagues — one per packaged scoring system (3v3 points / 5v5 percentage / 5v5 fargo 10-7, prefs = byte-exact PRESET_MAPPINGS) — each with 4 captained teams, lineup_size+1 rosters, and a scheduled round-robin. Idempotent. Paste into Studio after `pnpm db:reset`. Use this to test scoring across all 3 systems. |
| `database/dev_seed_minimal.sql` | DEV-ONLY: foundation-only seed (4 logins, org, 130 FL placeholders, handicaps) — no leagues/teams; build those via the wizard. Use when testing the wizard itself. |
| `database/dev_seed_many_orgs.sql` | DEV-ONLY: 100 fake organizations (owner, venue, 0–8 leagues each, every 10th pool closed) to see Find a League with lots of customers. No players/seasons. Safe to rerun || `database/dev_seed_many_orgs_remove.sql` | DEV-ONLY: removes only what `dev_seed_many_orgs.sql` made (marked by its emails) |
| `supabase/migrations/20260418000000_add_leagues_system_overrides.sql` | **Phase 2 Unit 4** — adds `leagues.system_overrides JSONB` for per-league dial overrides |
| `supabase/migrations/20260418000001_add_fargo_match_columns.sql` | **Phase 2 Unit 5** — adds `matches.fargo_start_points` + `match_games.winner_points`/`loser_points`/`loser_balls_pocketed` |
| `supabase/migrations/20260418000002_lock_tier1_preferences.sql` | **Phase 2 Unit 6** — DB trigger blocking UPDATE of `handicap_type` and `lineup_size` on league preferences (tier 1 mutability) |
| `supabase/migrations/20260418000003_add_matches_system_snapshot.sql` | **Phase 2 Unit 7** — adds `matches.system_snapshot JSONB` for per-match frozen tier-2 dials (tier 3 mutability) |
| `supabase/migrations/20260418000004_revise_fargo_columns.sql` | **Phase 2 revision** — drops 3 redundant Fargo columns (fargo_start_points, winner_points, loser_points); adds 3 always-tracked per-game flags (break_fouled, runout, win_by_forfeit). Fargo start-points now reuses home/away_games_to_win. |
| `supabase/migrations/20260419000000_add_fargo_start_points_negotiation.sql` | **Phase 3 Unit 11c** — adds `matches.fargo_start_points` + home/away confirm columns for the captain-negotiated start-points value |
| `supabase/migrations/20260501000002_teams_status_add_bye.sql` | **PR 1 bye-as-real-team** — adds `'bye'` to `teams_status_check` so byes can be represented as real teams rows. |
| `supabase/migrations/20260501000003_teams_captain_id_nullable.sql` | **PR 1 bye-as-real-team** — drops NOT NULL on `teams.captain_id` so bye rows (no captain) can be inserted. |
| `supabase/migrations/20260501000004_backfill_null_bye_matches.sql` | **PR 1 bye-as-real-team** — one-time backfill: replaces NULL `home_team_id`/`away_team_id` on legacy matches with real per-season bye-team rows. Includes pre-flight DO block enumerating abort conditions. |
| `supabase/migrations/20260501000001_team_fks_cascade_to_restrict.sql` | **PR 0 cascade safety net** — flips `matches.home_team_id`, `matches.away_team_id`, and `match_lineups.team_id` from `ON DELETE CASCADE` to `ON DELETE RESTRICT` so deleting a team can no longer silently destroy match/lineup history. See `docs/archive/plans/2026-04-29-001-fix-team-cascade-deletion-plan.md`. |
| `supabase/migrations/20260611000001_drop_team_mid_season_rpc.sql` | **Drop team mid-season** — `drop_team_mid_season(p_team_id, p_season_id)` SECURITY DEFINER RPC: atomically withdraws a team that has already played (past results preserved) and replaces it with a fresh BYE on every REMAINING match, so upcoming opponents get bye weeks. Companion to the pre-season `convertTeamToBye()` client path. |
| `supabase/migrations/20260611000002_add_team_schedule_position.sql` | **Change Season Length** — adds `teams.schedule_position`, persisted at matchup creation so a season can be re-paired when lengthened/shortened. Renumbered from `20260611000000` on recovery to clear a collision with `20260611000000_auto_forfeit_sweep.sql`. |
| `supabase/migrations/20260504000000_harden_prep_match_write_guards.sql` | **Lineup→scoring transition stability fix** — replaces `prep_match` body so ALL writes (thresholds, status, started_at) are guarded by `WHERE status = 'scheduled'`; drops `IF NOT FOUND` exception and wraps INSERT in `IF FOUND` so race-loser calls are true no-ops. See `docs/archive/plans/2026-05-04-001-fix-lineup-to-scoring-transition-stability-plan.md`. |
| `supabase/migrations/20260606000000_trigger_room.sql` | **Trigger workshop Unit 1** — `triggers` table (id, name, description, scope, `author_id` FK → `members(id)`, trigger_type, condition JSONB, action JSONB, rearm, timestamps) + CHECK constraints + BEFORE UPDATE/DELETE tamper trigger on `scope='official'`; seeds 4 official rows (Initial credit, Game-13 bonus, Sweep bonus, Empty Starter). Order is NOT stored (scoring-system-room concern). See `docs/plans/2026-06-06-001-feat-trigger-room-plan.md`. |
| `supabase/migrations/20260604000000_per_game_allocator_room.sql` | **Scoring System Workshop — Per-Game Allocator Room Unit 1** — `per_game_allocators` table (id, name, description, scope, `author_id` FK → `members(id)`, winner_side JSONB, loser_side JSONB, timestamps), CHECK constraints for scope + author_id pairing, BEFORE UPDATE/DELETE tamper trigger blocking modification of `scope='official'` rows, `preferences.per_game_allocator_id` UUID FK (ON DELETE RESTRICT), extended `resolved_league_preferences` view with the new COALESCE'd column, seeded 5 official rows (Percent 5-Man, 10-Point, 17-Point [base+formula form], 17-Point (Single Formula) [single self-contained formula], Empty Starter). See `docs/plans/2026-06-04-002-feat-per-game-allocator-room-plan.md`. |
| `supabase/migrations/20260509000001_messaging_phase1_conversations_participants.sql` | **Messaging Phase 1 / Unit 1** — schema foundations: `conversations.archived_at` (Phase 6 read-only gate prep), `conversation_participants.notification_mode` (tri-state replacement for legacy `is_muted` + `notifications_enabled`, with backfill), `conversation_participants.cannot_leave` (captain-force-membership flag, used by Unit 5 + Unit 6). Plus three CHECK-constraint widenings: `conversation_type` gains `'match_chat'`, `scope_type` gains `'match'`, participant `role` gains `'observer'`. All additive; legacy columns stay during deprecation window. |
| `supabase/migrations/20260509000002_messaging_phase1_messages_members.sql` | **Messaging Phase 1 / Unit 2** — `messages.is_system` flag + nullable `sender_id` + paired `messages_is_system_shape` CHECK (every row is either system-with-NULL-sender or user-with-sender, no other shape). `members.profanity_onboarding_completed_at` (Unit 9 modal). `members.deleted_at` (soft-delete, read by Unit 5 trigger). Intentionally ships **no RLS policies** — those tables have `rowsecurity=false` in dev (RLS-enablement is a separate planned effort). |
| `supabase/migrations/20260509000003_messaging_phase1_season_activation_trigger.sql` | **Messaging Phase 1 / Unit 4** — adds SECURITY DEFINER `auto_create_season_conversations(uuid)` plus trigger wrapper; trigger fires `AFTER UPDATE OF status ON seasons WHEN status flips to 'active'` and creates one team chat per team, one captain chat, one season-announcements chat, and an org-announcements chat (idempotent). Each chat creation is wrapped in `BEGIN/EXCEPTION` so a single failure doesn't strand others. Also adds `conversations` to the `supabase_realtime` publication. See `docs/plans/2026-05-09-001-feat-messaging-overhaul-phase-1-plan.md`. |
| `supabase/migrations/20260509000004_messaging_phase1_roster_captain_triggers.sql` | **Messaging Phase 1 / Unit 5** — four trigger functions that keep auto-managed chats in sync with roster + captain state: `team_players` INSERT (add participant, post "joined" only on real inserts via `xmax = 0`), `team_players` DELETE (set `left_at`, post "left" only when newly set), `teams` UPDATE OF `captain_id` (flip `cannot_leave` in both team and captain chats; multi-team captains keep `cannot_leave` on captain chat), `members` UPDATE OF `deleted_at` NULL→ts (mark every active participant row as left). All `SECURITY DEFINER`, `search_path = public, pg_catalog`, REVOKE PUBLIC/authenticated. See `docs/plans/2026-05-09-001-feat-messaging-overhaul-phase-1-plan.md`. |
| `supabase/migrations/20260513000001_messaging_phase1_unit7_polish.sql` | **Messaging Phase 1 / Unit 7 (polish)** — two changes. (1) `COMMENT ON COLUMN public.members.profanity_filter_enabled` reworded from "Forced ON for users under 18, optional for adults" to reflect the DOB-optional reality (forced ON only for *known* minors; toggleable for adults and members with no DOB on file). (2) `CREATE OR REPLACE FUNCTION public.increment_unread_count()` adds an explicit `IF NEW.is_system THEN RETURN NEW; END IF;` early-return so system messages never bump unread counts; today the implicit SQL NULL semantics achieve the same result but the explicit guard makes intent visible and survives future schema changes. Both statements are idempotent. See `docs/plans/2026-05-09-001-feat-messaging-overhaul-phase-1-plan.md` (Unit 7). |
| **Migrations backfilled by TOC sync — concise descriptions** | (the entries below were missing from the TOC; descriptions inferred from filename + adjacent context. Cross-reference the migration files for full SQL.) |
| `supabase/migrations/20251130010824_baseline.sql` | Initial schema baseline — all core tables (members, organizations, leagues, seasons, teams, matches, etc.) as they existed at the start of tracked migrations. |
| `supabase/migrations/20251130014152_add_rls_policies.sql` | First-pass RLS policies layered onto the baseline schema. |
| `supabase/migrations/20251201174359_add_app_logs_table.sql` | `app_logs` table for client-side logger output (used by `src/utils/logger.ts`). |
| `supabase/migrations/20251202194308_authorize_new_players.sql` | Org-level "require LO authorization before new players can join" flag + supporting logic. |
| `supabase/migrations/20251206000000_playoff_configurations.sql` | `playoff_configurations` table + related schema for per-season playoff config (bracket size, qualification rules). |
| `supabase/migrations/20251211000000_add_lineup_change_request.sql` | `lineup_change_requests` table for in-match captain-to-captain lineup change negotiations. |
| `supabase/migrations/20260602000000_add_swap_audit_columns.sql` | **Lineup-swap recalibration / Unit 1.** Adds `swap_requested_by_member_id` (UUID→members) + `swap_last_resolution` (JSONB) to `match_lineups` — provenance of who opened a swap request and the outcome (`{kind, by_member_id, resolved_at, position, old_player_id, new_player_id}`) of the most-recent resolved request, persisted after the pending `swap_*` columns clear. Substrate for the resolution toast + audit. See `docs/plans/2026-06-02-001-feat-lineup-swap-recalibration-plan.md`. |
| `supabase/migrations/20260602000001_swap_player_in_lineup_rpc.sql` | **Lineup-swap recalibration / Unit 3.** `swap_player_in_lineup(p_lineup_id, p_thresholds, p_resolution)` SECURITY DEFINER RPC — atomically applies an approved swap (new player at its position), cascades the new player into UNPLAYED `match_games` only, writes recomputed thresholds, and stamps `swap_last_resolution`, all in one transaction (mirrors `prep_match`). Data-integrity guards only (pending swap exists via `FOR UPDATE`, match in_progress, outgoing player has no completed games) — NO caller-identity check (per [[feedback_gate_ui_relax_rls]]; any scorekeeper may call). Test: `src/__tests__/database/swapPlayerInLineupRpc.db.test.ts`. |
| `supabase/migrations/20251212000000_enable_realtime.sql` | Adds core tables (matches, match_lineups, match_games, etc.) to the `supabase_realtime` publication. |
| `supabase/migrations/20251213000000_sync_match_lineups_with_matches.sql` | Trigger keeping `match_lineups` rows in sync with their parent `matches` row (status, timing). |
| `supabase/migrations/20251214114804_venue_table_configuration.sql` | Per-venue table-count + table-numbering configuration columns. |
| `supabase/migrations/20251214211103_match_table_assignment.sql` | `matches.table_number` + assignment logic so a match can be pinned to a specific venue table. |
| `supabase/migrations/20260615000000_bye_matches_skip_table_assignment.sql` | **BYE matches consume no table.** CREATE OR REPLACEs `assign_tables_for_week()` to also skip matches where either team is `status='bye'` — the original only skipped NULL-team matches, but byes are now real `teams` rows with real UUIDs, so they were being handed a real table. NULL checks kept (playoff-TBD). Original migration stays immutable (already in prod). |
| `supabase/migrations/20251215165551_allow_nullable_member_fields.sql` | Loosens NOT NULL on members fields that placeholder players don't have (email, etc.). |
| `supabase/migrations/20251216121115_placeholder_player_merge_system.sql` | **Placeholder-player merge** — foundational merge function + supporting columns for converting a placeholder into a registered member. |
| `supabase/migrations/20251216140000_allow_nullable_member_fields.sql` | Follow-up nullable relaxations for additional placeholder-friendly columns. |
| `supabase/migrations/20251216180000_enhanced_placeholder_search.sql` | RPC for placeholder search across multiple fields (nickname, alias, partial name). |
| `supabase/migrations/20251217144653_invite_tokens.sql` | `invite_tokens` table — one-time tokens for placeholder→registered claim flow. |
| `supabase/migrations/20251217152629_merge_placeholder_player.sql` | `merge_placeholder_player(...)` RPC — the actual merge entry point. |
| `supabase/migrations/20251217170000_check_pending_invites.sql` | `get_my_pending_invites` RPC + supporting view for the pending-invites modal. |
| `supabase/migrations/20251219103904_get_operator_player_stats.sql` | `get_operator_player_stats` RPC — operator-side aggregated stats per member across their orgs. |
| `supabase/migrations/20251219113254_get_operator_placeholders.sql` | `get_operator_placeholders` RPC — list of placeholder members owned by an org. |
| `supabase/migrations/20251219113430_remove_placeholder_from_team.sql` | RPC: safely remove a placeholder from a team without losing match history. |
| `supabase/migrations/20260410000000_extend_preferences_modular.sql` | **Modular handicap/scoring foundation** — adds modular preference columns (rating axis, scoring calculator, threshold strategy) to org/league preferences. |
| `supabase/migrations/20260410000001_add_fargo_to_members.sql` | `members.fargo_rating` column + supporting indexes for Fargo handicap support. |
| `supabase/migrations/20260410000002_threshold_charts.sql` | `threshold_charts` table — modular threshold lookup keyed by lineup geometry + chart strategy. |
| `supabase/migrations/20260410000003_seed_threshold_charts.sql` | Seeds the shipped threshold charts (BCA 3v3, BCA 5v5, etc.) into `threshold_charts`. |
| `supabase/migrations/20260410000004_add_threshold_chart_fk.sql` | FK from preferences to `threshold_charts` so leagues reference a chart by ID, not by string. |
| `supabase/migrations/20260415000000_seed_apa_2026.sql` | Seeds the APA 2026 preset (handicap chart + rules). |
| `supabase/migrations/20260417000000_add_modular_to_resolved_view.sql` | Extends the `resolved_preferences` view to project the modular axes through the org→league inheritance chain. |
| `supabase/migrations/20260420000000_relax_teams_roster_size_check.sql` | Loosens the `teams_roster_size_check` CHECK constraint to accommodate the incremental-roster-slots flow. |
| `supabase/migrations/20260422000000_placeholder_has_stats_function.sql` | **Placeholder lifecycle PR (1/23)** — `placeholder_has_stats(member_id)` helper used by the archive flow. |
| `supabase/migrations/20260422000001_archived_placeholders_table.sql` | **Placeholder lifecycle PR (2/23)** — `archived_placeholders` table for soft-archived placeholder members. |
| `supabase/migrations/20260422000002_placeholder_audit_log_table.sql` | **Placeholder lifecycle PR (3/23)** — audit-log table for every placeholder mutation (create/merge/archive/remove). |
| `supabase/migrations/20260422000003_add_match_lineups_player_fk.sql` | **Placeholder lifecycle PR (4/23)** — adds player_id FK on `match_lineups` so history survives merges. |
| `supabase/migrations/20260422000004_merge_placeholder_snapshot_and_audit.sql` | **Placeholder lifecycle PR (5/23)** — extends merge RPC to write a pre-merge snapshot + audit row. |
| `supabase/migrations/20260422000005_undo_merge_placeholder_rpc.sql` | **Placeholder lifecycle PR (6/23)** — `undo_merge_placeholder` RPC for rolling back a recent merge using the snapshot. |
| `supabase/migrations/20260422000006_invite_tokens_rejected_status.sql` | **Placeholder lifecycle PR (7/23)** — adds `'rejected'` to `invite_tokens.status` enum + supporting logic. |
| `supabase/migrations/20260422000007_auto_invite_on_placeholder_email.sql` | **Placeholder lifecycle PR (8/23)** — trigger auto-creates an invite token when a placeholder is given an email. |
| `supabase/migrations/20260422000008_pending_invites_left_join_team.sql` | **Placeholder lifecycle PR (9/23)** — fixes `pending_invites` view to LEFT JOIN teams (so invites without a team aren't dropped). |
| `supabase/migrations/20260422000009_enrich_pending_invites_rpc.sql` | **Placeholder lifecycle PR (10/23)** — extends `get_my_pending_invites` with org/league context fields. |
| `supabase/migrations/20260422000010_members_created_by_member_id.sql` | **Placeholder lifecycle PR (11/23)** — `members.created_by_member_id` column for attribution. |
| `supabase/migrations/20260422000011_placeholder_org_scoping.sql` | **Placeholder lifecycle PR (12/23)** — scopes placeholder visibility to the org that created them. |
| `supabase/migrations/20260422000012_fix_placeholder_trigger_split.sql` | **Placeholder lifecycle PR (13/23)** — splits an overloaded placeholder trigger into two narrower triggers. |
| `supabase/migrations/20260422000013_fix_get_invite_details_left_join.sql` | **Placeholder lifecycle PR (14/23)** — fixes a JOIN bug in `get_invite_details`. |
| `supabase/migrations/20260422000014_invite_tokens_fk_set_null.sql` | **Placeholder lifecycle PR (15/23)** — flips invite_tokens FKs to ON DELETE SET NULL so token rows survive parent deletions. |
| `supabase/migrations/20260422000015_audit_placeholder_to_registered_conversion.sql` | **Placeholder lifecycle PR (16/23)** — audit-row writer for the placeholder→registered conversion path. |
| `supabase/migrations/20260422000016_org_placeholders_for_merge.sql` | **Placeholder lifecycle PR (17/23)** — RPC listing org placeholders that are candidates for a target merge. |
| `supabase/migrations/20260422000017_delete_unused_placeholder_rpc.sql` | **Placeholder lifecycle PR (18/23)** — RPC to delete a placeholder that has no match history (safe path). |
| `supabase/migrations/20260422000018_placeholder_archive_flag.sql` | **Placeholder lifecycle PR (19/23)** — `members.archived_at` for soft archive (parallel to `deleted_at`). |
| `supabase/migrations/20260422000019_placeholder_remove_context.sql` | **Placeholder lifecycle PR (20/23)** — adds the team/league context onto remove-placeholder audit rows. |
| `supabase/migrations/20260422000020_merge_v2_org_check_via_members_column.sql` | **Placeholder lifecycle PR (21/23)** — tightens merge org-scope check using the members column rather than an indirect lookup. |
| `supabase/migrations/20260422000021_get_org_recent_merges_rpc.sql` | **Placeholder lifecycle PR (22/23)** — `get_org_recent_merges` RPC for the "recent merges" audit view. |
| `supabase/migrations/20260422000022_invite_tokens_optional_team_and_inviter.sql` | **Placeholder lifecycle PR (23/23)** — relaxes invite_tokens to allow NULL team_id/inviter for system-issued tokens. |
| `supabase/migrations/20260424000000_prep_match_rpc.sql` | First version of the `prep_match` RPC (later hardened by `20260504000000`). |
| `supabase/migrations/20260425000000_drop_fargo_start_points_columns.sql` | Drops the legacy `matches.fargo_start_points` family of columns superseded by the negotiated value. |
| `supabase/migrations/20260425000001_members_bca_number_unique.sql` | UNIQUE constraint on `members.bca_number`. |
| `supabase/migrations/20260429000000_replace_tier1_lock_with_status_aware.sql` | Replaces the blunt tier-1 lock trigger with a status-aware version that only blocks edits after the league has matches. |
| `supabase/migrations/20260429000001_extend_preferences_phase2_modular_axes.sql` | **Phase 2** — adds the second wave of modular axis columns to preferences. |
| `supabase/migrations/20260429000002_resolved_view_phase2_modular_axes.sql` | **Phase 2** — extends `resolved_preferences` view to project the new axes. |
| `supabase/migrations/20260429000003_rating_edit_audit_log_table.sql` | `rating_edit_audit_log` table — tracks operator edits to member ratings. |
| `supabase/migrations/20260429000004_threshold_charts_rls_production.sql` | Production-ready RLS policies for `threshold_charts`. |
| `supabase/migrations/20260429000005_rating_mutation_rpcs.sql` | `set_member_rating` + supporting RPCs that write the audit row alongside the rating change. |
| `supabase/migrations/20260501000000_matches_modular_columns.sql` | Modular-axis columns on `matches` (per-match frozen tier-3 dials). |
| `supabase/migrations/20260502000000_drop_team_format.sql` | Drops the legacy `team_format` column (superseded by the modular axis system). |
| `supabase/migrations/20260502000001_set_member_starting_handicap_rpc.sql` | `set_member_starting_handicap` RPC for the wizard's per-player handicap seeding step. |
| `supabase/migrations/20260502000002_prep_match_rpc_renamed_columns.sql` | Renames a handful of columns referenced by `prep_match` to align with the modular-axis naming. |
| `supabase/migrations/20260505000000_match_games_value_columns.sql` | Adds `match_games.winner_balls_pocketed` / `loser_balls_pocketed` / counter-value columns for the per-game-points calculator (`accumulated_per_game`). |
| `supabase/migrations/20260529000001_team_join_cascade.sql` | **Onboarding cascade / Unit 1.** `teams.join_token` (persistent forwardable per-team link) + `team_join_requests` lifecycle table (status pending/approved/rejected/cancelled, expires_at 30d, acknowledged_at) with team/status index + two partial-unique guards (per-user dedup, per-spot race). Additive, no RLS. |
| `supabase/migrations/20260529000002_get_team_join_view.sql` | **Onboarding cascade / Unit 2.** `get_team_join_view(token)` SECURITY DEFINER RPC (granted anon + authenticated) resolving a token to the public-safe join payload — names only; the authz boundary while RLS is off. |
| `supabase/migrations/20260529000003_request_team_join.sql` | **Onboarding cascade / Unit 3.** `request_team_join(token, claimed_member_id?)` SECURITY DEFINER RPC (authenticated only) — the only path that files a join request; derives requester from `auth.uid()` + team from the token (never client input), returns `{ok, reason, status}` covering the guard states. |
| `supabase/migrations/20260529000005_join_requests_for_approver.sql` | **Onboarding cascade / Unit 5 (read).** `get_join_requests_for_approver()` — pending requests across every team the caller captains OR staffs, de-duplicated, with person/team/league labels + `has_open_placeholders` (drives Replace + the Add guard). Plus STABLE helpers `league_display_name(uuid)` + `member_display_name(uuid)`. |
| `supabase/migrations/20260529000006_team_placeholders_for_claim.sql` | **Onboarding cascade / Unit 5.** `get_team_placeholders_for_claim(team_id)` — a team's unclaimed placeholders + `placeholder_has_stats` record flag for the Replace picker; captain/org-staff gated. |
| `supabase/migrations/20260529000008_join_link_distribution.sql` | **Onboarding cascade / Unit 7.** `rotate_team_join_token(team_id)` (leak rotation, captain/staff gated; submitted requests unaffected) + `get_org_teams_for_onboarding(org_id)` (**superseded + dropped 2026-06-06** by the league-scoped RPC below). |
| `supabase/migrations/20260606010000_onboard_captains_league_scope.sql` | **Onboard captains re-scope.** Adds `get_league_teams_for_onboarding(league_id)` — one row per **non-bye** team in the league whose captain is **still a placeholder** (`members.user_id IS NULL`); team + captain name + join link; org-staff gated against the league's org; self-clears as captains register (no season filter needed). Drops the org-scoped `get_org_teams_for_onboarding`. See `docs/plans/2026-06-06-002-fix-onboard-captains-league-scope-plan.md`. |
| `supabase/migrations/20260529000007_my_approved_join_requests.sql` | **Onboarding cascade / Unit 3 (notify).** `get_my_approved_join_requests()` (caller's approved-but-unacknowledged joins + labels) + `acknowledge_join_request(id)` (stamp so the "you're in" popup shows once, own-request scoped). |
| `supabase/migrations/20260529000004_approve_join_request.sql` | **Onboarding cascade / Unit 4.** `approve_join_request(request_id, action, claimed_member_id?)` SECURITY DEFINER RPC — captain/org-staff one-tap Add/Replace/Decline; reads team_id from the row, resolves org via `teams.league_id`, `FOR UPDATE` race-guard, actor from `auth.uid()`. Also widens `'captain_approve'` in BOTH the merge RPC whitelist (recreated verbatim from `20260422000020`) AND the `archived_placeholders` actor_role CHECK. |
| `supabase/migrations/20260525000000_game_confirmations.sql` | **Many-eyes Layer-2 / Unit 1** — append-only `game_confirmations` table (every vouch + full result snapshot + `action` confirm/vacate marker); FKs on match_id/game_id/confirmer_id, snapshot columns FK-free; on the `supabase_realtime` publication + `REPLICA IDENTITY FULL`. Officiality stays on `match_games.confirmed_by_*` (additive only). |
| `supabase/migrations/20260526000000_game_confirmations_is_initiator.sql` | **Many-eyes Layer-2 / Phase 2 Amendment A** — adds `is_initiator boolean NOT NULL DEFAULT false` to `game_confirmations`. Distinguishes rows from `handleConfirmScore` (filled details from scratch = `true`) vs `confirmOpponentScore` (just tapped Confirm = `false`). **NO unique index** — multiple initiators per `(game_id, side)` are deliberately allowed (agreement = stronger confirmation, disagreement = the dispute path that auto-clears the game). |
| `supabase/migrations/20260528000000_game_confirmations_auto_confirmed.sql` | **Scoring participation modes / Unit A** — adds `auto_confirmed boolean NOT NULL DEFAULT false` to `game_confirmations`. `true` only when the vouch came from the confirmer's Auto-Confirm mode (no modal — scan-fired); `false` for a manual tap, an initiator entry, or a vacate marker. Integrity metric only (auto-vouches are weaker evidence than manual); never affects officiality or counting. |
| `supabase/migrations/20260609193503_drop_redundant_before_delete_match_lineups_trigger.sql` | **Bugfix** — drops the redundant `trigger_auto_delete_match_lineups` (BEFORE DELETE on `matches`) + its function. It deleted a match's lineups, but `match_lineups.match_id` (NOT NULL) already CASCADEs on match delete, so it was redundant — and as a BEFORE trigger mutating rows in the same multi-row delete (via `matches.home/away_lineup_id → match_lineups SET NULL`) it broke bulk match deletes (`clearSchedule` / regenerate matchups) with Postgres error **27000**, surfaced as HTTP **400**. Verified on a 54-match season: delete now succeeds, zero orphaned lineups. |
| `supabase/migrations/20260612000000_approve_surface_roster.sql` | **Approve surface — richer cards (Unit 1).** Extends `get_join_requests_for_approver()` with a captain summary (`captain_name` + `captain_is_placeholder`) and adds `get_team_roster_for_approver(team_id)` — a team's full roster (registered + claimable placeholders), each marked `is_captain`/`is_registered`/`claimable`/`has_stats`, captain first. Captain is unioned in from `teams.captain_id` so the "seat the captain" target always appears even when the captain isn't a `team_players` row. Captain-OR-org-staff gated (mirrors `get_team_placeholders_for_claim`). Additive. |
| `supabase/migrations/20260621000000_schedule_decouple_labels_and_types.sql` | **Schedule decouple — Phase B1.** Backfills blackout/season-end-break labels into the `notes` column, collapses `season_end_break` rows into `blackout`, and narrows the `week_type` CHECK to regular/blackout/playoffs (one transaction). `week_name` stays (NOT NULL, now unread) until Phase C drops it. Part of the derive-week-numbers-from-position refactor (see `docs/plans/2026-06-14-001-refactor-schedule-matchup-decoupling-plan.md`). |
| `supabase/migrations/20260818000000_onboarding_full_captain_name.sql` | **Onboarding list shows the captain's full name.** CREATE OR REPLACEs `get_league_teams_for_onboarding` so `captain_name` is the captain's first + last name (was nickname-first `member_display_name`, e.g. "Mike J.") — the LO needs the real name to know who each join link is for. Only that one field changes. |
| `supabase/migrations/20260611000000_auto_forfeit_sweep.sql` | **Auto-forfeit sweep — first pg_cron job.** `create extension pg_cron` + `sweep_auto_forfeits()` (SECURITY DEFINER) + a daily `cron.schedule` at 06:00 UTC. One set-based query over ALL leagues: for every `scheduled`, unplayed, **past-due** match (its week's `scheduled_date < CURRENT_DATE`) where **exactly one team is captainless**, declares the captained team the winner (`winner_team_id` + `status='completed'` — how standings already count a win). Both-captained → ignored; neither-captained → skipped (deferred). This is what makes BYE weeks + dropped-team weeks auto-resolve. Forfeit SCORING (points) deferred. Self-healing. Test: `src/__tests__/database/autoForfeitSweep.db.test.ts`. |
| `supabase/migrations/20260904160417_tournament_brackets.sql` | **Tournament bracket tool — Free Tier v1 (whole feature, consolidated).** One migration = the entire schema + server surface. **Tables:** `brackets`, `bracket_participants`, `bracket_matches` (the match tree as pointer-columned rows: `next_match_id`/slot for the winner, `loser_next_match_id`/slot for double-elim drops); non-enumerable `uuid` `share_token`; child rows CASCADE on bracket delete; nullable PAID-AWARE `member_id` hook (unused in v1); `brackets` + `bracket_matches` on `supabase_realtime` with `REPLICA IDENTITY FULL`. **RPCs:** `get_bracket_share(uuid)` (anon names-only public-read boundary while RLS off, mirrors `get_team_join_view`); `start_bracket(uuid, jsonb)` (atomically persists the engine tree — seed→participant + engine-key→match-uuid — and goes `live`); `advance_bracket_winner(uuid, uuid)` (guarded advance: acts only when still `ready`+unwon, propagates winner→next + loser→loser_next, activates/removes the conditional grand-final reset, readies newly-full matches, completes the bracket, bumps `last_activity_at`); `sweep_stale_brackets(int default 7)` (inactivity janitor — cascade-deletes closed + idle brackets, called at create time). The three write RPCs are `authenticated`-only (`REVOKE EXECUTE … FROM PUBLIC, anon` — Postgres/Supabase auto-grant to anon, so revoked since the public share route is a real anon surface); `get_bracket_share` stays anon. Tests: `brackets.schema` / `brackets.lifecycle` / `brackets.sweep` `.db.test.ts`. |
| `supabase/migrations/20260905163726_bracket_paid_foundation.sql` | **Tournament PAID foundation — Phase A, Units A1 + A3 (paid schema + charge seam).** Adds to `brackets`: `tier` (free\|paid, CHECK), `premium_features` (text[], the organizer's checklist), `game_type`, and the **charge-at-checkout seam** `charged_at` + `charge_amount_cents` (recorded at Start; $0 mock, Jack's Stripe charge slots in). Also adds `bracket_participants.entry_fee_paid` (organizer-asserted paid/unpaid for the `payment_tracker` feature — cash collected outside the app). A CHECK (`brackets_premium_implies_paid_check`) enforces the tier↔premium_features invariant (any feature checked ⇒ tier=paid). **The card-on-file does NOT live here** — it's a per-player asset in `payment_methods`; the FK `brackets.payment_method_id` (added in the payment_methods migration) points at the card to charge. **No sweep change** — tournaments stay disposable in BOTH tiers. All columns nullable/defaulted so free brackets are unaffected. Test: `brackets.paid.schema.db.test.ts`. |
| `supabase/migrations/20260905220235_bracket_hopper_roster.sql` | **Tournament PAID foundation — Phase C, Unit C1 (hopper + roster schema).** `bracket_hopper` (candidate pool: registered = `member_id` set, walk-up = `member_id` NULL + `display_name`; `status` hopper\|official; `paid_status`; `added_via` search\|link\|qr; `seed`; UNIQUE(bracket_id, member_id) — NULLs exempt so multiple walk-ups OK) + `bracket_roster` (organizer's sticky REGISTERED past players; UNIQUE(organizer, player)). Trigger `add_to_bracket_roster_on_admission` auto-adds a registered player to the roster on hopper→official (sticky; never removed on eject; walk-ups excluded). `bracket_hopper` on realtime + REPLICA IDENTITY FULL. Test: `bracket.hopper.db.test.ts`. |
| `supabase/migrations/20260905221350_bracket_hopper_read.sql` | **Tournament PAID foundation — Phase C, Unit C1 (hopper read RPC).** `get_bracket_hopper(bracket_id)` — SECURITY DEFINER, column-projected read of a bracket's candidates with registered players' member fields joined (nickname, player number, home) for display/disambiguation; walk-ups return null member fields. Authenticated-only (revoke anon; caller=created_by authz deferred to the RLS pass). |
| `supabase/migrations/20260905225243_bracket_join.sql` | **Tournament PAID foundation — Phase C, Unit C2 (self-add join).** Adds `brackets.join_token` (DB-generated uuid, backfilled, NOT NULL, UNIQUE — the QR/link token, DISTINCT from the anon view-only `share_token`) + `join_bracket_hopper(join_token, via)` SECURITY DEFINER RPC: the authenticated caller adds THEMSELVES to the hopper (member resolved from `auth.uid()`, never the token) while `status='setup'`; repeat join is a no-op (ON CONFLICT DO NOTHING). Returns `{ok, reason?, bracket_id?, bracket_name?}` (`not_found`/`not_accepting`/`not_signed_in`). Authenticated-only (revoke anon). Test: `bracket.join.db.test.ts`. |
| `supabase/migrations/20260906141649_bracket_roster_read.sql` | **Tournament PAID foundation — Phase C, Unit C3 (roster read RPC).** `get_bracket_roster(bracket_id)` — SECURITY DEFINER, column-projected read of the organizer's sticky **past players**, joined to `members` for nickname/number/home display. The organizer is derived from `brackets.created_by` (never passed in), and the result **excludes anyone already in this bracket's hopper** — that filter is what keeps the hopper screen's three groups duplicate-free and stops a one-tap add from hitting `UNIQUE(bracket_id, member_id)`. Unknown bracket → `[]`, never an error. Authenticated-only (revoke anon). Tests: `bracket.hopper.db.test.ts`. |
| `supabase/migrations/20260906150028_bracket_hopper_finalize.sql` | **Tournament PAID foundation — Phase C, Unit C3 (start-time conversion).** `finalize_bracket_hopper(bracket_id, include_waiting)` — the seam between the hopper (who might play) and the bracket (who IS playing): optionally admits everyone still waiting as unpaid, assigns contiguous seeds 1..N over the official list in arrival order, then replaces `bracket_participants` from it — carrying `member_id`, `display_name`, and `paid_status` → `entry_fee_paid` (COALESCEd, since that column is NOT NULL and an unflagged entry is simply not paid). Returns the count for the tree generator. Setup-only (a second call on a live bracket raises), refuses fewer than 2 players, and leaves **`start_bracket` untouched** — after this runs, the paid flow starts through exactly the same code path as the free one. Authenticated-only (revoke anon). Test: `bracket.finalize.db.test.ts`. |
| `supabase/migrations/20260906151140_bracket_walkup_roster.sql` | **Tournament PAID foundation — Phase C, Unit C3 (remembered walk-ups).** `bracket_walkup_roster` (organizer + typed name, UNIQUE per organizer on `lower(btrim(display_name))` so "Slim"/"slim" are one regular) + an admission trigger mirroring the registered-roster one — a walk-up is remembered when ADMITTED, never on eject. Rewrites `get_bracket_roster` to return registered members AND remembered walk-ups as ONE list (`member_id` set vs NULL), each half still excluding anyone already in this bracket's hopper — walk-ups matched by trimmed case-insensitive name, the only identity they have. **Creates no global member or placeholder**: a remembered walk-up is a private note in one organizer's list, so the walk-ups-are-tournament-scoped decision holds. Carries a **reserved, always-NULL `handicap` column** — free text, since the handicap SYSTEM is the `handicap_races` feature's decision; nothing writes it yet, it is there so remembering one costs no migration later. Test: `bracket.walkupRoster.db.test.ts`. |
| `supabase/migrations/20260906152223_bracket_roster_forget.sql` | **Tournament PAID foundation — Phase C, Unit C3 (roster housekeeping).** `forget_bracket_roster_entry(member_id, display_name)` removes ONE person from the calling organizer's remembered past players — a registered player by id, or a walk-up by case-insensitive name. The past-players list is sticky by design (an eject never removes anyone), so this is the deliberate way out; **single-target on purpose — no bulk clear**, the blast radius is wrong for a list built up over months. The organizer is resolved from `auth.uid()`, never passed in, which is the safety property while RLS is off. Returns false (not an error) when there was nothing to remove, so a double tap is harmless. Test: `bracket.rosterForget.db.test.ts`. |
| `supabase/migrations/20260906171456_bracket_hopper_unique_name.sql` | **Tournament PAID foundation — Phase C, Unit C3 (one name per tournament).** Unique index on `(bracket_id, lower(btrim(display_name)))` — first come, first served, case- and trim-insensitive. **Deliberately reverses** the earlier "walk-up de-dup is the organizer's judgment" position: that was right for the free tier (which has no hopper and where a human reads the bracket), and wrong once automation identifies a player by name — self-scoring, table alerts and handicap lookups all break identically on two Tim Ps. Enforced in the DATABASE because a UI check can't decide a race between two simultaneous joins. `join_bracket_hopper` gains a `name_taken` outcome (and an `already_in` no-op answered FIRST, so a re-scan never reports the player's own name as taken). Test: `bracket.join.db.test.ts`. |
| `supabase/migrations/20260906172524_bracket_player_view.sql` | **Tournament PAID foundation — Phase C, Unit C3 (player view).** `get_bracket_player_view(join_token)` — the THIRD read, because neither existing one fits: `get_bracket_hopper` carries the PII that lets an organizer tell same-name players apart (can't reach a poster link), and `get_bracket_share` reads `bracket_participants`, which don't exist until Start. Returns names-only waiting + official lists, the tournament rules, participants + matches once started, and **`me`** — the caller's own row resolved from `auth.uid()`, the ONLY place a paid flag appears. **Anon-callable on purpose** (a walk-up has no account); the projection is the authorization boundary, same posture as `get_bracket_share`. Tests: `bracket.join.db.test.ts`. |
| `supabase/migrations/20260906181438_bracket_walkup_self_add.sql` | **Tournament PAID foundation — Phase C, Unit C3 (walk-up self-add).** `add_self_as_walkup(join_token, display_name)` — an accountless player types a name on the tournament page and lands in the waiting room. **Deliberately opens an ANONYMOUS write**, reversing the authenticated-only hopper posture: the waiting room is a *proposal* the organizer must admit from, so abuse is tidying rather than corruption, and requiring an account would lose exactly the walk-in this feature exists for. Guards, all in the DB because an input box is bypassable: setup-only, `real_players` required, a **128-entry cap**, a **12-character** name limit, and one-name-per-tournament reported as `name_taken`. The length limit lives in the function, NOT on the column — organizer-typed names and registered nicknames write the same column and aren't bound by the self-entry box's rule. Tests: `bracket.join.db.test.ts`. |
| `supabase/migrations/20260906204115_my_tournaments.sql` | **Tournament PAID foundation — "tournaments I'm in".** `get_my_tournaments()` returns the tournaments the CALLER is playing in (from their `bracket_hopper` row), excluding closed ones and ones they created. Returns each **`join_token`**, because a player's home for a tournament is the join page — deliberately NOT the `share_token`, which is the spectator view. Member resolved from `auth.uid()`; an anonymous caller gets `[]` rather than an error. A walk-up can't appear here and can't be made to: there's no account to look them up by, so their only route back is the link their own browser remembered. Test: `bracket.myTournaments.db.test.ts`. |
| `supabase/migrations/20260906205201_organizer_add_registered.sql` | **Tournament PAID foundation — organizer search-add.** `add_registered_to_hopper(bracket_id, member_id)`. **An RPC rather than a client insert because the display name must be derived the SAME WAY `join_bracket_hopper` derives it** (nickname → full name → 'Player'): a name picked in the browser could differ from the one that player gets by scanning the code, and since a name may appear only once per tournament, that mismatch would surface as a phantom collision nobody could explain. Setup-only, registered-only (a placeholder belongs to a league), `already_in` as a no-op answered before the name check, and `name_taken` reported rather than a constraint error. Test: `bracket.organizerAdd.db.test.ts`. |
| `supabase/migrations/20261101201022_members_nav_favorites.sql` | **Menu favorites** — `members.nav_favorites text[]` (nullable, no default): the menu entry ids a member starred. NULL = never customised (no favorites). On the member, not the device, so favorites follow the player between phone and computer. Run locally with `supabase migration up` (if that refuses because your DB has other branches' migrations, run this file directly — it's `IF NOT EXISTS`). |
| `supabase/migrations/20261028204853_tiebreaker_default_best_of_3.sql` | **"Accept tie" off default** — `preferences.tiebreaker_format` default + every stored `accept_tie` row + the `resolved_league_preferences` fallback all become `best_of_3_short_race`. Value stays legal in the CHECK because frozen match snapshots may carry it. `tiebreaker_trigger` untouched (nothing acts on it). |
| `supabase/migrations/20261101223223_start_match_when_both_lineups_locked.sql` | **Match starts only when BOTH lineups lock** — trigger on `match_lineups` (unlocked → locked) sets `matches.started_at` once the home and away lineups are both locked; locks the match row so simultaneous locks can't both miss it; never moves an existing start (tiebreaker re-lock). Replaces the lineup screen's guess, which always started the match on the first lock. |
| `supabase/migrations/20261028194312_tiebreak_records.sql` | **Tiebreak record (Unit 1 of the tiebreaker-record plan)** — `match_tiebreakers` (one per match: games_needed, game_count, players_per_side, game_type, winning_team_id, resolved_at) + `match_tiebreaker_lineups` (one per side, five slots + handicaps + own lock). The winning side's tiebreak lineup is the anti-sandbagging credit list. No RLS (same as match_lineups); both on realtime. |
| `supabase/migrations/20261028043311_restore_profanity_filter_to_resolved_view.sql` | **Restores `profanity_filter_enabled` to `resolved_league_preferences`** (league → org → off, the original 20251202194308 chain). It fell out when 20260417000000 rebuilt the view, so `getOperatorProfanityFilter` threw on every call and the team editor's profanity check never ran. `CREATE OR REPLACE` so it only appends the column and keeps grants. |
| `supabase/migrations/20260919182736_add_host_designation.sql` | **Game-room host designation** — one catalog row (`host`) so the game room (separate service) can check host status via `member_has_designation(user_id, 'host')` instead of `members.role`, and the app via `useUserProfile().hasDesignation('host')`. Granted by manual SQL (no UI). |
| `supabase/migrations/20260919172451_add_designations_store.sql` | **Designations Phase 1 (slice 4)** — introduces the designations store and moves the developer master key into it, deprecating `members.role`. New `designations` catalog (data-driven, seeded `developer`) + `member_designations` grants table (one active record per designation via partial unique on `ended_at IS NULL`; tracks granted/ended per D2/D3/D5). New plpgsql `member_has_designation(user_id, designation)` helper (STABLE, SECURITY DEFINER, pinned search_path) — the single SQL/RLS check. Rewrites `log_report_status_change` + the `rules_page_events` policy to use it. Migrates existing `role='developer'` rows. Grants are manual SQL only (no UI); the column itself is dropped later with the RLS pass. |
| `supabase/migrations/20260916194432_add_league_scope_to_organization_staff.sql` | **Designations Phase 1 (slice 1)** — adds `organization_staff.league_id` (nullable = org-wide, set = one league only) for scoped staff grants (req O3/O4). Same-org integrity enforced in-DB via composite FK `(organization_id, league_id) → leagues (organization_id, id)` (MATCH SIMPLE skips the check when `league_id` is NULL). Adds `leagues_org_id_id_unique` as the FK target + `organization_staff_league_id_idx`. |
| `supabase/migrations/20260905172511_payment_methods.sql` | **Per-player card-on-file** (tournament paid foundation, Phase A). New `payment_methods` table: one saved card per row, **owned by `member_id`**, reusable for anything the player pays for (tournaments, dues, ...) — matches Stripe's model (charges reference a card by id). Cols: `stripe_customer_id`, `stripe_payment_method_id` (token), `card_last4`, `card_brand`, `nickname` (optional label, for >1 card later), `verified_at`, `is_default` (partial-unique: one default per member). Adds `brackets.payment_method_id` FK (ON DELETE SET NULL) = the card charged at Start. Mock today; Jack's Stripe install backs the token fields. The LO org card (`organizations`) is left as-is (future consolidation points it here). Test: `payment_methods.schema.db.test.ts`. |
| `supabase/migrations/20260916171612_game_rooms.sql` | **Game Room / Unit 1** — `rooms` + `room_phones` (one row per DEVICE; a seat is a socket), both published + REPLICA IDENTITY FULL; dials as functions (`room_table_cap` 3, `room_seats_per_host` 4, `room_presence_grace` 2 min, `room_activity_threshold` 5 min); `room_validate_tables` (the plug-in contract check: reserved? exists? uuid room_id? cascade FK to rooms? published? full replica?); `room_seats` (distinct hosts present × 4 − devices present); RPCs `create_room` / `join_room` (FOR UPDATE + seat check, `not_shared` on free rooms) / `room_heartbeat` / `set_room_game` (validate → WIPE old tables by room_id → update) / `set_room_settings` (no wipe) / `set_room_shared` / `close_room` (cascade) / `get_room` / `get_room_by_token` (`{found:false}` once gone). Interim host gate `room_member_is_host` = role in (league_operator, developer) | Every caller resolved auth.uid() → members; nothing granted to anon; helpers revoked from authenticated too |
| `supabase/migrations/20260916184405_game_rooms_sweep.sql` | **Game Room / Unit 2 — RETIRED by `20261103155510_room_host_designation_and_cap.sql`** (job unscheduled, function dropped). Originally: `sweep_stale_rooms(p_idle_hours default 24)` deletes rooms whose `last_activity_at` is older than the window (cascade takes phones + game rows), returns the count; scheduled DAILY at 07:00 UTC by pg_cron as `game-room-sweep`, an hour after `auto-forfeit-sweep` — with the 24 h window a room lives 24–48 h after the last phone leaves (Ed, 2026-09-19: tidying, not a deadline; was hourly) | Keyed on state → idempotent + self-healing; revoked from anon AND authenticated (pg_cron runs as owner); mirrors the auto-forfeit sweep |
| `supabase/migrations/20260916200041_room_coin_flips.sql` | **Game Room / Unit 6** — the first tenant table `room_coin_flips` (room_id cascade, caller/flipper phone FKs cascade, `call`/`face` heads|tails checks, two-phones check; published + REPLICA IDENTITY FULL) + RPCs: `start_room_coin_flip(room, caller_phone, flipper_phone)` (caller must be one of them), `call_room_coin(flip, call)` (caller phone only; changeable until thrown, then `already_thrown`), `throw_room_coin(flip)` (flipper phone only; needs a call; DATABASE picks the face from `random()` exactly once) | The face is never client-supplied — two phones cannot disagree. `room_phone_is_mine` helper revoked from everyone; RPCs authenticated-only |
| `supabase/migrations/20260919182053_room_house_seats.sql` | **Game Room / Unit 8 — the HOUSE model.** Seats belong to the HOST across every room they own, and A SEAT IS A SCREEN: `room_house_seats()` dial (4), `house_seats(owner)` = present phone rows (one row = one websocket, the owner's own included) across all the owner's rooms — the ONLY seat math; `room_seats(room)` reshaped to `{devices, used, seats, open}`; `create_room` (is_host = owns), `join_room` (same device same room = refresh; every other screen needs a seat; per-owner advisory lock), `set_room_shared` (no is_host rewrite) replaced | Closes the leak where one paid host could stand at 20 doors and leave 40 people on sockets, or hand 30 tablets to a league; hosts no longer stack; room count irrelevant to cost → no cap. Ed 2026-09-19: "if they count it we should count it" |
| `supabase/migrations/20261009175826_room_remove_phone.sql` | **Game Room** — `remove_room_phone(phone_id, device_id)`: the room OWNER drops one screen. Frees its house seat at once, clears it from the players list, and its game rows go with it (the phone FKs cascade). Refuses non-owners (`not_host`) and the caller's own device (`is_self` — leaving is navigating away); an already-deleted row returns `ok` with `already_gone` | NOT a ban: the member may rejoin with the invite link they hold. A real block list would be a `room_bans` table + one check in `join_room`; deliberately not built (Ed 2026-10-09 — the case served is a screen left on a table holding a seat) |
| `supabase/migrations/20261010154316_room_leave.sql` | **Game Room** — two fixes for the same flaw Ed found ("that would mean I could be in 2 rooms at the same time… I am not wasted space for the next person in line"): `leave_room(room_id, device_id)` deletes the CALLER'S OWN row at once so Exit frees the seat instead of waiting out the 2-min grace (returns `{ok, left}`; never touches another member's row; does NOT bump room activity, so leaving can't keep an abandoned room alive); and `house_seats` now counts **DISTINCT device_id** instead of rows | A screen shows one page at a time, so one device is one seat however many stale rows it owns — closes the double-charge when a screen moves rooms without using Exit (tab closed, back button, dead battery). The grace window itself is unchanged: a sleeping phone still keeps its seat |
| `supabase/migrations/20261010155926_room_guest_list.sql` | **Game Room — the guest list vs who's here.** `room_phones.left_at` added; `leave_room` rewritten to RETIRE THE HEARTBEAT (backdate `last_seen_at` past the grace) and KEEP the row, so the seat frees at once but the room stays on the member's guest list and the same screen walks back in free (`join_room` clears `left_at` on rejoin); `room_state` now carries `has_left` so the list says **left** vs **away** | The row is two facts — "let in" (guest list) and "looking now" (presence). Unit 11 deleted it to free a seat and threw the invitation away with it. Deleting a row is now ONLY the host's × (`remove_room_phone`) = the real removal, new invite needed. Ed 2026-10-10 |
| `supabase/migrations/20261010181642_room_heartbeat_clears_left.sql` | **Game Room** — `room_heartbeat` now also sets `left_at = NULL`: being here cancels having left. Found by Ed in testing — the room page does not call `join_room` when a row already exists, so nothing cleared the flag and a screen that had ever used Exit read "host · left" while its owner sat looking at it | Side effect by design: `left_at` is not a column the client's realtime filter ignores, so the one beat that clears it reaches every other screen immediately — they see the person return without waiting out the 15 s poll |
| `supabase/migrations/20261010225123_room_occupancy.sql` | **Game Room — a room seats what its GAME says.** `room_occupancy_cap()` dial (8), `rooms.max_screens` written at creation from `GameDefinition.screens.max` (validated 1..cap, else `bad_occupancy`) exactly like `game_tables`; `join_room` clears TWO limits — the room's occupancy (`room_full`, "this game seats N") checked FIRST, then the owner's house seats (`full`); `room_seats` returns `room_max` beside the house figures; `room_state` carries `max_screens` | Coin flip declares 2/2, so a third screen can't join a game with nothing for it to do. The house limit is BILLING and spans rooms; the room limit is the GAME. A rejoin on a listed device skips both. Ed 2026-10-10: "a coin flip only needs 2 people… if there are 3 or 4 who is flipping against who?" |
| `supabase/migrations/20261103155510_room_host_designation_and_cap.sql` | **Room Race Unit 2 — who may hold rooms, and how many.** `room_member_is_host` now asks `member_has_designation(user_id, 'host')` (developer passes) instead of `members.role`; the `game-room-sweep` cron job is unscheduled (guarded) and `sweep_stale_rooms` dropped, so rooms no longer self-delete; new `room_cap_per_host()` dial (10) checked in `create_room` under the `room_house:` advisory lock — counts EVERY room the caller owns, free and shared, refuses `too_many_rooms` with `max` | A league operator is no longer a host by role alone. Free rooms count because tidying them was the sweep's other job. `create_room` body copied from the occupancy migration with only the cap check added. Tests: `rooms.create.db.test.ts`. |
| `supabase/migrations/20260910175307_races_sandbox.sql` | **RACE tables** — `races` (two players, a goal PER SIDE so a handicapped race is not a special case, break rule, game type, NO parent pointer), `race_games` (one row per game actually played — APPENDED, never pre-created), `race_confirmations` (many-eyes, mirrors `game_confirmations`) | `race_games` mirrors `match_games` **column-for-column ON PURPOSE** — `home_action`/`away_action`, `winner_player_id`, achievement flags, `winner_value`/`loser_value`, `confirmed_by_home`/`away`, `vacate_requested_by` — so the existing ScoringDialog / ConfirmationDialog / deriveDissents read a race game with NO shim, and a league can adopt races without a second scoring implementation. Carries a NULL `winner_team_id` because a league race DOES sit under two teams. Unique (race_id, game_number) makes a double-append impossible. REVOKE ALL + GRANT SELECT, not just the write verbs — the default grant to anon includes TRUNCATE |
| `supabase/migrations/20260910181344_race_engine.sql` | **RACE ENGINE** — `create_race` (the two players, a goal EACH, break rule, game type), `start_race` (name who breaks, write game 1 — now propose / confirm, see `20261103160633_race_first_breaker_confirm.sql`), `record_race_game` (enter a result + vouch), `confirm_race_game` (the other player agrees → official → race finishes OR grows its next game), `vacate_race_game` (wipe a result, un-finish the race) | **A race is LINEAR** — both players are at the table the whole time, so games can't be played or entered out of order (the round-robin reason for out-of-order scoring doesn't exist here). A result goes only on the earliest UNSETTLED game; a wipe comes only off the LATEST game with a result. To fix game 3 of 5 you reverse 5, then 4, then 3, and vacate sweeps the trailing empty rows with it. That linearity is what keeps the score a plain count. The append lives SERVER-side inside the confirming transaction, under `FOR UPDATE` on the race row — both phones hit the gate at the same instant, so a client-side append would write two game 6s. If the opponent enters a DIFFERENT result instead of confirming, the first player's vouch is cleared (they never saw this result). All functions revoked from PUBLIC **and** `anon` (two separate default grants); `race_advance` revoked from `authenticated` too — it never checks who is calling |
| `supabase/migrations/20261103160633_race_first_breaker_confirm.sql` | **Room Race Unit 3 — who breaks is agreed by BOTH players.** Adds `races.first_breaker_proposed_side` + `first_breaker_proposed_by` (member FK; both-or-neither CHECK) and replaces `start_race`: no proposal → record it (`state: proposed`); the proposer again → replace it; the OTHER player with the SAME side → `first_breaker_side` set, `in_play`, game 1 written (`state: started`); the other player with a DIFFERENT side → `not_your_proposal` (+ `proposed_side`, `proposed_by_side`), proposal unchanged; non-player `not_in_race`; after start `already_started` | `first_breaker_side` stays NULL until the confirm, so `race_breaker_side` / `race_advance` are untouched. The proposal columns are KEPT after the start (a record of who named the breaker). No "change" for the non-proposer — the app does not referee. Grants restated (PUBLIC + anon revoked). Tests: `race.engine.db.test.ts` |
| `supabase/migrations/20261103161418_room_races.sql` | **Room Race Unit 4** — `room_races` (room_id cascade FIRST so it passes `room_validate_tables`, `race_id` cascade, `seq` unique per room, `owns_race` default true, `rematch_requested_by`), published + REPLICA IDENTITY FULL, REVOKE ALL + GRANT SELECT. AFTER DELETE trigger deletes the race only when `owns_race`. RPCs: `open_room_race(room)` (lock room; first call creates host-vs-earliest-guest race from `rooms.settings` base/break_rule/game_type, refusing `missing_setting`; later calls return the latest race), `request_room_race_rematch(room)` (other player already asked → accepts), `answer_room_race_rematch(room, accept)` | Race tables stay parent-free; a casual race dies with its room by construction, and a tournament can later link with `owns_race=false` so its result survives |
| `supabase/migrations/20261202011505_player_pools.sql` | **Player Pool / U1a**: `player_pools` (type organization / tournament / personal + matching owner CHECK, `is_open` default true, `join_token`; one pool per owner per type) + `player_pool_members` (source prospect / invited / previous, nights, looking_for, player + owner notes, hidden, opted_out); trigger gives every organization its pool + backfill; `is_player_pool_staff(pool)` | Previous players are NOT copied in: they come live from team history. Plan `docs/plans/2026-12-01-001-feat-player-pool-plan.md` |
| `supabase/migrations/20261202011544_player_pool_public_rpcs.sql` | **Player Pool / U1b**: `search_player_pools(q)` (anon; open pools; matches org / LO / venue / city / zip, contains or pg_trgm close spelling; returns `matched_on`), `get_player_pool_public(id | token)` (anon; no contact info; caller sees own answers, never `hidden`), `join_player_pool` (link = invited, search = prospect on open pools; clears hide + opt-out), `leave_player_pool` | |
| `supabase/migrations/20261202011645_player_pool_staff_rpcs.sql` | **Player Pool / U1c** (staff only): `get_organization_player_pool(org)`, `get_player_pool(pool)` (pool rows UNION everyone ever on a team in the org; last played, current teams, contact, notes), `set_pool_member` (hide / note; creates a previous row), `set_player_pool_open` | Label computed in the app (`poolLabel.ts`) |
| `supabase/migrations/20261228192021_change_season_start_date_fn.sql` | **Change Start Date, all or nothing**: `change_season_start_date(...)` applies the app's start-date plan in one transaction (lock season, re-check played games, refuse an out-of-date plan, delete/park/land weeks, season + league dates, clear sweep auto-forfeits) | Refusals tagged START_*; unexpected failures START_STEP_FAILED with the step in DETAIL (app error SCH-02) |
| `supabase/migrations/20261228212852_join_view_ok_clears_decline.sql` | **Join page decline OK**: `get_team_join_view` skips a decline the player already OK'd (acknowledged), so the link offers Ask to join again, and returns `viewer_request_id` for the OK | Copied from 20261222172147; tested in get-team-join-view.test.ts (7) |
| `supabase/migrations/20261228232533_team_players_join_org_pool.sql` | **Team players are in the pool** (Ed 2026-12-28): pool source 'team'; triggers add a registered player to the organization pool when put on a team or when a placeholder registers (never re-adds someone who removed themselves); one-time sweep of everyone already on a team; `get_player_pool_public` `me` gains belongs / is_staff / share_token and staff can open a closed pool | Tested in teamPlayersInPool.db.test.ts |
| `supabase/migrations/20261228235945_staff_join_org_pool.sql` | **Staff are in the pool** (Ed 2026-12-28): pool source 'staff'; trigger adds a new staff member to the organization pool (keeps an existing source or a removal); one-time sweep of current staff | Tested in teamPlayersInPool.db.test.ts (7-9) |
| `supabase/migrations/20261229002726_pool_required_to_play.sql` | **The pool is required to play** (Ed 2026-12-28): placeholders join the pool too; a roster row on a current team is refused for someone who left the pool (PLAYER_LEFT_POOL); `players_who_left_pool` for Edit Team's pre-save check; asking to join a team rejoins the pool; `leave_player_pool` refuses a captain and takes others off current teams; `me.current_teams`; clean-up | Tested in poolRequiredToPlay.db.test.ts, teamPlayersInPool.db.test.ts |
| `supabase/migrations/20261229173006_player_picker_search.sql` | **`search_players(query, scope, org)`** — the one search behind the new Player Picker: `pool` = the organization's pool minus people who left; `all` = registered players; name, "first last" or player number; 50 max | Tested in playerSearch.db.test.ts |
| `supabase/migrations/20261229194634_player_codes_with_purpose.sql` | **Player codes with a purpose** (`player_codes`, purpose `add_to_team`: open while on screen, 30-min backstop, anyone may scan): `open_my_player_code` / `close_my_player_code` / `resolve_player_code`. Also **merge_placeholder_into_member_v2 locks the placeholder** so two claims at once take turns | Tested in playerCodes.db.test.ts, claimRace.db.test.ts |
- `20261208170216_top_player_pools.sql` - `top_player_pools()` (public): up to 10 open organization pools ranked by active leagues, for Find a League's starting list
- `20261208223912_player_pool_interests_and_hello.sql` - Player Pool interests (games, running leagues) on `player_pool_members`; every join answer optional; `send_player_pool_hello(pool)`: the "I joined" message FROM the player to the org's league operators (DM, or one group chat for several), once per joining
- `20261209162610_player_pool_hello_carries_answers.sql` - Player Pool stores no picks: drops nights/games/league_ids/looking_for/player_note; `join_player_pool(pool, token)` is just "add me"; `send_player_pool_hello(pool, leagues, nights, games, looking_for, note)` writes the picks into the message only; `me` gains `hello_conversation_id`
- `20261209175124_player_pool_review_fixes.sql` - Pre-PR review fixes: hello reuses a remembered chat only if its members are exactly the player + today's operators; search picks the best match per pool THEN orders and cuts to 25; `set_pool_member` refuses people who never played for or joined the org; a player in a closed pool can still open its page (to leave); staff list current teams in calendar order
- `20261222172147_join_view_reports_declined.sql` - `get_team_join_view` also reports the caller's latest request when it was declined (`rejected`), so /join says "Not added this time" with Ask again (onboarding overhaul 1.4).
- `20261222174725_invite_details_returns_email.sql` - `get_invite_details` also returns `invite_email` (the address the invite went to), so the claim page can fill it in (onboarding overhaul 2.1).
- `20261222215306_seed_championship_dates_2027.sql` - Official BCA 2027 (now Feb/Mar) and APA 2027 championship dates, dev-verified; sources in the file.
- `20261223000039_join_request_alerts.sql` - Join request alerts (onboarding 2.2): a new request sends a DM FROM the player to the captain (with an account), else to the org staff; skips blocked pairs; never fails the request. `join_request_alert_recipients(team)` is where a future "tell staff every time" setting goes.
- `20261223002429_onboarding_captain_invite.sql` - The LO's "Captains to onboard" list also returns each captain's id and saved email (onboarding 2.3), for the per-captain Invite button.
- `20261223004614_join_request_suggested_spot.sql` - Onboarding 2.4: `join_request_suggested_spot(request)` picks the open spot a joiner most likely is (the spot they chose, else same email, else the only same-name spot); the approver feed carries it as `suggested_member_id` / `suggested_reason` / `suggested_name`.
- `20261223015749_my_invite_pools.sql` - Invite a Friend: `get_my_invite_pools()`, the organizations the signed-in player belongs to (staff, in the pool and not opted out, or on a team there), each with its pool join token.
- `20261223030403_invite_from_anywhere.sql` - Onboarding 2.5, invites from any screen: `get_invite_details` also returns `organization_name`; `add_invited_member_to_org_pool(member, org)` (service_role) puts a player who accepted a no-team invite in the organization's Player Pool.
- `20261223034255_pool_to_team.sql` - Onboarding 2.6, Pool to team: `get_org_teams_for_placement(org)` (teams in unfinished seasons, still playing, with player_count / roster_size; staff only) and `add_pool_member_to_team(team, member)` (refuses not_staff / not_open / not_in_pool / already_on_team).
- `20261223041423_player_current_teams.sql` - Onboarding 2.7: `get_player_current_teams(member)` (teams in unfinished seasons, still playing, with league name; signed-in callers).
- `20261223182831_invite_details_full.sql` - Invite landing (Ed 2026-12-23): `get_invite_details` adds nickname, venue name/city/state, season, league; `reject_invite_as_me(token)` (caller's email must match, pending only); `placeholder_games_by_league(member)` (completed, both-confirmed, no tiebreakers).
- `20261227182055_join_link_follows_signup.sql` - Join by link (Ed 2026-12-27): trigger files the join request when someone who signed up from a team link (auth metadata `join_token`) creates their profile; `get_my_join_requests()`; `cancel_my_join_request(id)`.
| `src/race/types.ts` | Race row types + the `RaceSeat` / `RaceView` view-models | `RaceSeat` is the shape the room is HANDED — who the two people are, which side, what to call them, and their target — resolved by the HOST (a tournament from bracket seats, a league from a lineup + two teams). The room derives none of it |
| `src/race/useRaceData.ts` | Fetches races / race_games / race_confirmations + the realtime subscription | staleTime 0 + refetch on mount/reconnect, mirroring league live-scoring. Realtime is an ACCELERANT — any event refetches, payloads are never merged, so a missed message delays agreement rather than losing it. Own `race:<id>` channel, released when the tab is hidden (shared `useHiddenRelease`) and refetching all three on EVERY SUBSCRIBED (Room Race Unit 6) |
| `src/race/__tests__/useRaceRealtime.test.ts` | Tests the race channel's catch-up and release | Bindings on `race:<id>`; first SUBSCRIBED invalidates race + games + confirmations; an error status does not; hidden past the window → released, back → new channel catches up; a short hide never touches it |
| `src/race/useRaceView.ts` | Assembles everything the room renders from | Computes `activeGameNumber` (earliest unsettled — the only game a result may go on) and `vacatableGameNumber` (last with a result — the only one that may be reversed), mirroring the engine's linear rule. Only SETTLED games move the scoreboard |
| `src/race/useRaceActions.ts` | The four race RPCs as mutations (`useCreateRace` removed with `/race/new` — the room creates races server-side via `open_room_race`) | Tables are SELECT-only for the browser, so this is a thin caller with no direct-write path to drift from. RPCs answer `{ok, reason}` rather than throwing — most refusals are ordinary situations, shown as sentences. `start` is propose / confirm; a `not_your_proposal` clash toasts "<name> already picked — confirm, or sort it out at the table" (names via the optional `nameOf`) and refetches |
| `src/race/ScoreRace.tsx` | **The race room** — a COMPONENT that takes a race id | Not a page that finds one: it drops into a game room, a tournament, or a future league night unchanged. Reuses `ScoringDialog` + `ConfirmationDialog` as-is — a race collecting results its own way would be a second scoring implementation |
| `src/race/RaceGamesList.tsx` | The game rows, drawn with the league's `GameButtonRow` (Break vs Rack, tap the winner) — and where a player MEETS the linear rule | Columns default to Player 1 left / Player 2 right (own `useGameDisplayMode` key); the "B" badge marks the breaker; tap the headings to flip to Break / Rack. Vacate renders on exactly ONE row (the last game with a result); Confirm on the pending game waiting on this viewer (re-opens a waved-off dialog); only the active game takes a tap; spectators get disabled buttons. Trophy marks agreed winners, never colour alone |
| `src/race/RaceScoreboard.tsx` | Two players, what each won, what each NEEDS — in the league scoreboard's clothes (blue home / orange away cards, name · side header, big `won/goal` "Wins") | Stand-in until the modular scoreboard rebuild. Shows BOTH targets always — in a handicapped race they differ (7 vs 4). Winner gets a trophy + "Won the race" |
| `src/race/FirstBreakerPrompt.tsx` | The one question before a race starts: who breaks? — set by one player, confirmed by the other | Three states for the viewer: nobody picked (two name buttons) / I picked (my pick named + "Waiting for <them> to confirm", buttons stay live to change it) / they picked (their pick + Confirm ONLY — the app does not referee). Names and words, never colour alone. After it the break rule takes over |
| `src/race/ScoreRacePage.tsx` | Thin route wrapper — turns a URL into a race id | Keeping URL-reading HERE is what lets the room be hosted anywhere |
| `src/race/__tests__/RaceGamesList.test.tsx` | Tests the race rows: Vacate on exactly one game, breaker on the left, Confirm only when waiting on me, trophy on agreed games, spectator buttons disabled | The button placement IS the rule as far as a player is concerned — on a middle game the server would refuse and they'd see an unexplainable failure |
| `src/race/__tests__/ScoreRace.test.tsx` | `extras={false}` hides the extras and records every flag false; the default still sends a ticked Break & Run | The room race is winner-only (friendly games feed no stats); the sandbox and future tournaments keep the extras |
| `src/race/__tests__/FirstBreakerPrompt.test.tsx` | Tests the who-breaks prompt's three states from the viewer's side | Nobody picked → two names; I picked → my pick named in words + waiting + both buttons live; they picked → Confirm only (one button). Disabled while busy |
| `src/race/__tests__/useRaceActions.test.tsx` | Tests the `not_your_proposal` refusal copy | Names the player who already picked (falls back to "The other player") and refetches the race detail |
| `supabase/migrations/20260916144323_late_entry_writes_hopper_row.sql` | **FIX: a late entrant can see their own tournament.** `add_late_entry` wrote `bracket_participants` only, but `get_bracket_player_view` builds its lists from `bracket_hopper` — so a latecomer was invisible to their own phone, `JoinHopperPage` read that as "the organizer removed me" and WIPED their remembered name, and `add_self_as_walkup` then refused (`not_accepting` — the bracket is live). Playing in a tournament, locked out of its page | Now writes an `official` hopper row too. UPDATE-or-insert, not a plain insert: `bracket_hopper` carries unique indexes on (bracket_id, lower(btrim(display_name))) and (bracket_id, member_id) that the participants-only guards never had to satisfy — a never-admitted sign-up would have hit an unhandled unique violation. That person is the LIKELIEST latecomer, so their row is admitted rather than refused. A walk-up keeps THEIR OWN spelling (the page matches by exact string, so admitting "Rocket" as "rocket" locks them out anyway). Someone else's row → new `name_waiting` reason, distinct from `name_taken` |
| `supabase/seed.sql` | Full local dev DB dump — auto-applied on `supabase db reset`. **Local only, never runs against production.** |
| `supabase/seed_test_users.sql` | 4 synthetic test auth users (player/operator/captain/owner; password hashed by pgcrypto at seed time — password `test-password-123`). **Dev-only — run manually via `docker exec ... psql`.** |
| `supabase/seed_members.sql` | 20 placeholder players (no `user_id`) spanning Fargo 300–580 ratings for wizard/team-management testing. **Dev-only — not wired into auto-seed; run manually when the local DB needs a bench of fake members.** |

---

## ⚠️ Known Duplicates & Issues

### 🔴 Duplicate Files (MUST RESOLVE)

| File | Location 1 | Location 2 | Action Needed |
|------|-----------|-----------|---------------|
| `MatchCard.tsx` | `/components/MatchCard.tsx` | `/components/schedule/MatchCard.tsx` | Determine canonical version, delete duplicate |
| `TeamCard.tsx` | `/components/TeamCard.tsx` | `/components/player/TeamCard.tsx` | Are these different? If same, consolidate |
| `VisibilityChoiceCard.tsx` | `/leagueOperator/VisibilityChoiceCard.tsx` | `/components/privacy/VisibilityChoiceCard.tsx` | Consolidate to `/components/privacy` |

### 🟡 Legacy/Deprecated Files (DELETE AFTER VERIFICATION)

*(Previously listed entry for `cUsersshodbpersonalsupabase-learning-hubsrcutilsscheduleGenerator.ts` — confirmed not present on disk during the 2026-05-19 TOC sync; removed.)*

### 🟠 Organizational Issues

See [RESTRUCTURE_PLAN.md](RESTRUCTURE_PLAN.md) for complete list of 20 organizational problems.

**Top Issues:**
1. Features split across multiple top-level directories (operator, player, components, pages, hooks, utils)
2. Root `/components` directory overcrowded with 15+ uncategorized components
3. Utils directory has 20+ files with unclear organization
4. Modal components scattered across 4+ locations
5. No clear pattern for page vs feature vs component organization

---

## 🔍 Quick Reference: Find By Feature

| Feature | Primary Locations | Key Files |
|---------|------------------|-----------|
| **Authentication** | `/login`, `/context` | `Login.tsx`, `UserProvider.tsx`, `members.sql` |
| **User Profile** | `/profile`, `/components/privacy` | `Profile.tsx`, `PrivacySettingsSection.tsx` |
| **League Management** | `/wizards/league-v2`, `/operator`, `/leagueOperator`, `/components/operator`, `/services` | `LeagueWizardV2Page.tsx`, `createNewLeagueFlow.ts`, `leagueService.ts`, `leagues.sql` |
| **Season Management** | `/operator`, `/components/season`, `/services` | `SeasonCreationWizard.tsx`, `seasonService.ts`, `seasons.sql` |
| **Schedule Generation** | `/operator`, `/components/schedule`, `/utils`, `/data/matchupTables` | `scheduleGenerator.ts`, `SeasonScheduleManager.tsx` |
| **Team Management** | `/operator`, `/components/player`, `/hooks`, `/api/hooks`, `/api/mutations` | `TeamManagement.tsx`, `useTeamManagement.ts`, `useTeams.ts`, `useTeamMutations.ts`, `teams.sql` |
| **Match Lineup** | `/player`, `/components/lineup`, `/hooks/lineup`, `/utils/lineup`, `/api/hooks` | `MatchLineup.tsx`, `useLineupState.ts` + sibling hooks under `/hooks/lineup/`, `useMatchLineupMutations.ts`, `lineups.sql` |
| **Scoring (3x3)** | `/player`, `/components/scoring`, `/hooks`, `/database/scoring3x3` | `ScoreMatch.tsx`, `UnifiedScoreboard.tsx`, `useMatchScoring.ts`, `match_games.sql` |
| **Messaging** | `/pages`, `/components/messages`, `/api/queries`, `/api/mutations`, `/api/hooks`, `/database/messaging` | `Messages.tsx`, `MessageView.tsx`, `useMessages.ts`, `api/queries/messages.ts`, `api/mutations/messages.ts` |
| **Venues** | `/operator`, `/components/operator` | `VenueManagement.tsx`, `VenueCard.tsx`, `venues.sql` |
| **Official Rulebook Reader** | `/rules`, `/officalBCARulebook/cleaned`, `/scripts/clean-rulebook` | `RulesPage.tsx`, `RuleDetailPage.tsx`, `useRulebook.ts`, `scripts/clean-rulebook.ts`, `rules_page_events.sql` |
| **League House Rules** | `/rules` (reader overlay), `/rules/house/:scope/:scopeId/:ruleId`, `/league-rules/:orgId`, `/league-settings/:leagueId` (authoring) | `HouseRuleForm.tsx`, `HouseRulesList.tsx`, `HouseRuleDetailPage.tsx`, `LeagueHouseRulesSection.tsx`, `useHouseRules.ts`, `house_rules.sql`, `leagues_ignore_org_house_rules.sql` |
| **Player Registration** | `/newPlayer` | `NewPlayerForm.tsx`, `usePlayerFormSubmission.ts` |
| **Reporting** | `/operator`, `/pages` | `ReportsManagement.tsx`, `AdminReports.tsx` (live schema in `supabase/migrations/20251130010824_baseline.sql`; legacy drafts archived 2026-05-13) |
| **Wizards/Forms** | `/wizards`, `/components/wizard`, `/components/forms`, `/data`, `/flows` | `WizardFlowShell.tsx`, `createNewLeagueFlow.ts`, `seasonWizardSteps.tsx` |
| **Game Room + Room Race** (GATED non-prod) | `/rooms`, `/rooms/games/coinflip`, `/rooms/games/race`, `/race`, `/realtime` | `RoomPage.tsx`, `games/registry.ts`, `RoomRace.tsx`, `ScoreRace.tsx`, `useRoomRealtime.ts`, `useHiddenRelease.ts`, `room_races.sql` |

---

## 📝 Important Notes & Patterns

### UI Components
- **Always use shadcn/ui components** from `/components/ui` for consistency
- Never use raw HTML elements (`<button>`, `<input>`, `<label>`, `<select>`)
- Use `Calendar` component for all date inputs (never `<input type="date">`)

### Date Handling
- **Always use utilities from `/utils/formatters.ts`** for timezone-safe date handling
- `parseLocalDate(isoDate)` - Convert ISO string to Date in local timezone
- `formatLocalDate(date)` - Convert Date to ISO string in local timezone
- Never use `new Date('2024-01-15')` directly (causes timezone bugs)

### Package Management
- **Use `pnpm`** (not npm) for all package operations
- Lock file: `pnpm-lock.yaml`

### Database
- Local Supabase instance for development
- Migrations in `/database` folder
- SQL files must be run manually on local instance

### Testing
- Tests in `/__tests__` directory
- Run tests: `pnpm run test`
- Coverage: `pnpm run test:coverage`

### Build Commands
- Dev: `pnpm run dev`
- Build: `pnpm run build` (includes typecheck)
- Typecheck: `pnpm run typecheck`
- Lint: `pnpm run lint`

---

## 🔄 Maintenance Instructions

### When Creating a File
1. Add entry to appropriate section in this table of contents
2. Include file purpose and relationships

### When Moving a File
1. Update file location in table of contents
2. Check "Quick Reference" section for affected features
3. Note the move in RESTRUCTURE_PLAN.md if part of reorganization

### When Deleting a File
1. Remove from table of contents
2. If deprecated/legacy, move from main sections to "Known Issues"
3. Document reason for deletion

### When Renaming a File
1. Update all references in table of contents
2. Search for old name to ensure no orphaned references

---

*This table of contents is a living document. Update it whenever ANY file or folder is created, moved, renamed, or deleted.*

**Last Full Audit**: 2025-11-01
