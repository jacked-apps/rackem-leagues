# List for Ed

One line per item. The group is the priority; the link holds the detail.
Only Ed moves items into Now or Next. New items go to Later (ideas to Wish list).
Finishing an item means deleting its line and its `docs/list/` file in the same PR.
How it works, and the item format: "The list" in `CLAUDE.md`.

## Now

- [Onboarding overhaul: every way into a team made easy, before the January leagues](docs/plans/2026-12-22-001-feat-onboarding-overhaul-plan.md)


## Next

- [Add a way to remove a bye team (only "Fill" exists today)](docs/list/2026-06-09-remove-bye-team.md)
- [Check on staging that schedule week numbers run 1 to N with no duplicates](docs/list/2026-06-30-staging-week-numbers-check.md)
- [Send app email through MXroute - production sign-in codes first, then email invites](docs/list/2026-04-21-staging-email.md)
- [The nightly bye/forfeit settle only runs for a night once at least one real match that night was played](docs/list/2026-12-28-bye-sweep-waits-for-real-play.md)

## Later

- [Database rules so removed members and announcement chats are truly read-only](docs/list/2026-05-12-past-member-readonly-rls.md)
- [Add a test proving one failed team chat does not break season activation](docs/list/2026-05-12-season-activation-failure-test.md)
- [Make every nickname tappable to show the player's full name](docs/list/2026-05-27-tappable-player-name.md)
- [Write full glossary entries for the scoring-system and win-calculator stubs](docs/list/2026-05-30-glossary-scoring-stubs.md)
- [Drop the unused week_name column once the staging week check passes](docs/list/2026-06-30-drop-week-name-column.md)
- [Decide what happens to beta mock cards on file once real Stripe is live](docs/list/2026-09-05-mock-cards-on-file.md)
- [Make the LO application use the shared PaymentMethodSetup component](docs/list/2026-09-05-reuse-payment-method-setup.md)
- [Let a league operator fix a lineup on a match that has already started](docs/list/2026-10-28-lo-fix-finished-lineup.md)
- [Playoffs page shows the final standings and the playoff matchups once set](docs/list/2026-11-01-playoffs-page-standings-and-matchups.md)
- [Let an operator switch the team bonus on or off for league and playoffs](docs/list/2026-11-01-team-bonus-on-off-setting.md)
- [Finish the last notification controls - rate limits, pause-until, @mention alerts](docs/list/2026-11-02-notification-leftovers.md)
- [Give matches one full-record query, and make every mutation refresh stale data](docs/list/2026-11-04-consolidate-match-queries.md)
- [Around 2026-12-02, count how many Now and Next items had gone stale](docs/list/2026-11-04-four-week-list-check.md)
- [Line up the league games-list buttons the way the room race does](docs/list/2026-11-04-league-games-list-alignment.md)
- [Move to Supabase CLI v3 on purpose (config.toml, CI and both deploys together)](docs/list/2026-11-05-supabase-cli-v3.md)
- [Build a league finder so a player with no team can find a league near them](docs/list/2026-11-13-league-finder.md)
- [Turn on a code check that flags a save fired off and never waited on](docs/list/2026-11-16-floating-promise-lint.md)
- [Go through every test, make sure each one can actually fail, and cut the ones that add nothing](docs/list/2026-11-16-test-suite-audit.md)
- [Match-night chats for both teams that close themselves after the match](docs/list/2026-11-17-match-night-chats.md)
- [Flag a match result that doesn't add up, without ever blocking the match](docs/list/2026-11-18-flag-results-that-dont-add-up.md)
- [Before a league with a new setup goes live, give that setup's scoring code the full test pass](docs/list/2026-11-19-guard-new-setup-before-it-goes-live.md)
- [Halve card padding on phones across the whole app, so lists show more per screen](docs/list/2026-12-08-mobile-card-padding.md)
- [Mark where each search result matched on every search in the app, not just Find a League](docs/list/2026-12-08-search-highlight-everywhere.md)
- [Want ads - players looking for a team, and teams looking for a player](docs/list/2026-12-09-want-ads.md)
- [A developer-only page to enter and verify the BCA and APA championship dates each year](docs/list/2026-12-22-championship-dates-dev-page.md)
- [Give every error message a code (like INV-03) so a pasted error points to one spot in the code](docs/list/2026-12-22-error-codes-everywhere.md)
- [Invite window - Email / Save only / Share link together, drop Invite Only, say "Saved, not emailed yet"](docs/list/2026-12-27-email-invite-screen.md)
- [Let an operator ban one specific person from their organization's Player Pool](docs/list/2026-12-28-ban-from-player-pool.md)
- [Handle teams left without a captain - message the operator to assign one, and flag them on the operator dashboard](docs/list/2026-12-28-captainless-teams.md)
- [A banner under the DEV / BETA bar that nags developers when there's no upcoming BCA or APA championship date](docs/list/2026-12-28-championship-date-nag-banner.md)
- [Only captains and organization staff can make the app send an invite email, with a daily limit per sender](docs/list/2026-12-28-lock-down-invite-emails.md)
- [Split the one big dev seed into a few pieces (logins, players, org, leagues) that can each be re-run on their own](docs/list/2026-12-28-split-dev-seed.md)
- [Make Insert / Remove Week Off and Revert all-or-nothing, like Change Start Date](docs/list/2026-12-28-week-off-all-or-nothing.md)
- [Tests owed - everything built but not yet tried by Ed, to do in one sitting](docs/list/2026-12-31-tests-owed.md)

## Wish list

- [Email the devs when next year's BCA or APA championship dates are missing](docs/list/2026-04-16-championship-date-reminders.md)
- [Show the regular match score and the tiebreak result on a tied match](docs/list/2026-05-02-tied-match-end-screen.md)
- [More league-setup warnings, and let LOs tell us whether presets worked](docs/list/2026-05-03-setup-warnings-and-preset-feedback.md)
- [Let a league operator hide or show scoring events right from the scoring popup](docs/list/2026-05-09-lo-edit-mode-scoring-popup.md)
- [Let an LO start an opt-in back-and-forth chat for everyone in the org](docs/list/2026-05-12-org-wide-group-chat.md)
- [Let captains add non-team members, like a spouse, to the team chat](docs/list/2026-05-12-team-chat-outside-adds.md)
- [A modules instruction manual on the Learn page, separate from the glossary](docs/list/2026-05-31-modules-manual.md)
- [Resume the player-picker consolidation brainstorm](docs/list/2026-06-09-player-picker-consolidation.md)
- [Optionally rename leftover "View Schedule" buttons to "Matchups"](docs/list/2026-06-13-matchups-label-sweep.md)
- [Seed a finished season so the playoff fill-in can be watched locally](docs/list/2026-06-13-seed-played-match-and-finished-season.md)
- [Past-match result cards on the schedule could show more in less room](docs/list/2026-10-29-past-match-result-cards.md)
- [Schedule a tournament ahead of time so players can find it nearby and join its hopper early](docs/list/2026-11-16-scheduled-tournaments-finder.md)
- [Let a venue owner see and manage what's booked at their venue](docs/list/2026-11-16-venue-owner-view.md)
- [A printable blank scoresheet, for nights the internet is down](docs/list/2026-11-17-printable-scoresheet.md)
- [Friend list - players, LOs, directors, organizations and venues connect and see where friends play](docs/list/2026-12-01-friend-list.md)
- [Developer-only customer view - every organization's activity, to spot who to reward](docs/list/2026-12-08-dev-customer-view.md)
- [Staging-only dev tools to set up invite and email tests in one tap](docs/list/2026-12-23-dev-test-tools.md)
- [See another player's stats from their name](docs/list/2026-12-23-view-another-players-stats.md)
- [Limit placeholder players once onboarding is as simple as it can be](docs/list/2026-12-28-limit-placeholders.md)

## Gated

- [Custom colour schemes (preview), a fourth theme choice beside Light, Dark and System](docs/list/2026-11-01-gated-custom-colour-schemes.md)
- [Become a Host, the $1/mo or $10/yr purchase that makes you a host](docs/list/2026-11-04-gated-become-a-host.md)
- [Game Room - multi-phone rooms with the two-phone coin flip](docs/list/2026-11-04-gated-game-room.md)
- [LMS handicap calculator, a dev and staging tool](docs/list/2026-11-04-gated-lms-handicap-calculator.md)
- [Room Race - a race to 5 as the room's second game](docs/list/2026-11-04-gated-room-race.md)
- [Scoring Workshop, still in active development](docs/list/2026-11-04-gated-scoring-workshop.md)
- [Email invites - a captain or operator emails a player their invite link (staging only)](docs/list/2026-12-14-gated-email-invites.md)
- [One-tap email invites - the email signs the player in; new players get their name prefilled, then Join](docs/list/2026-12-22-gated-one-tap-invites.md)
- [Leaving a Player Pool while on a team (takes you off the organization's current teams) - DON'T un-gate until Ed tests it](docs/list/2026-12-29-gated-leave-pool-teams.md)
- [Player codes - My player code on Profile and Scan player in Edit Team (needs a real phone camera test)](docs/list/2026-12-29-gated-player-codes.md)
