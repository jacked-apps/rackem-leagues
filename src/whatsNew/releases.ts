/**
 * @fileoverview What's New — the release notes users read.
 *
 * ── HOW TO ADD AN ENTRY ──────────────────────────────────────────────────────
 *
 * In the PR that makes the change, add ONE file to `src/whatsNew/notes/` (format
 * in that folder's README). Not a line in this file: every PR editing the same
 * list is what made open PRs conflict with each other. Write it while the
 * effect is fresh; reconstructing a fortnight of work from commit subjects at
 * release time is how notes end up unreadable.
 *
 * If your PR has no user-facing effect — a refactor, a test fix, a dependency
 * bump — add nothing, and put `[no-changelog]` in the PR description. That's a
 * normal, expected answer; the CI check just insists you give one.
 *
 * ── HOW TO WRITE IT ──────────────────────────────────────────────────────────
 *
 * The reader is a pool player, not an engineer.
 *
 *   - Say what changed FOR THEM, not what we did.
 *   - No jargon. None. Not "service worker", "migration", "race condition",
 *     "cache", "dispatcher". If a word only makes sense to us, it doesn't go
 *     on the page.
 *   - Name the thing they can see — the button, the screen, the chat.
 *   - Name WHO does it: "League operators can now…", "Captains can…". A
 *     reader assumes anything on the page is something they can do (Ed
 *     2026-12-23 read an operator-only invite as "I can make myself
 *     captain"). Set `audience` too, so the page files it under that heading.
 *   - One or two sentences. If it needs a paragraph, it's two entries, or it
 *     doesn't belong.
 *
 * Be candid, including about our own mistakes. The point of this page isn't a
 * polished image, it's evidence that somebody is paying attention:
 *
 *   ✅ "For about a week the app couldn't install its own updates. That's
 *       fixed — tapping Update now actually updates it."
 *   ❌ "Fixed an issue where the app could fail to update."
 *
 * Two limits, both about accuracy rather than image: don't overstate the damage
 * either, and never blame a user or their device for something that was ours.
 *
 * ── AT RELEASE ───────────────────────────────────────────────────────────────
 *
 * Nothing to do. `npm version` (how releases are cut) runs
 * `scripts/stamp-whats-new.mjs` through the `version` script in package.json.
 * It moves every waiting note into a new block below the STAMP marker, builds
 * the summary from the notes' headlines, and deletes the note files, all
 * inside the version commit that gets tagged. Releasing is never a step
 * someone has to remember.
 *
 * Released blocks are history: edit one only to correct it.
 *
 * @see docs/plans/2026-09-05-002-feat-whats-new-plan.md
 * @see docs/plans/2026-11-01-001-fix-whats-new-zero-step-release-plan.md
 */

import { PENDING_ENTRIES } from './pendingNotes';

/**
 * What kind of change this is, which decides where it sits on the page.
 *
 * Grouped rather than chronological: a big new feature buried between two small
 * fixes gets missed, and someone skimming wants the new things first. Fixes go
 * last — worth publishing, not worth leading with.
 */
export type EntryKind = 'feature' | 'improvement' | 'fix';

/** Who an entry is for, beyond everyone. */
export type Audience = 'captains' | 'operators';

/** One line on the page. */
export interface ReleaseEntry {
  /** Plain language, present tense, no jargon. See the writing rules above. */
  text: string;
  /**
   * Defaults to `improvement` — the middle ground, and the safest thing for an
   * untagged entry to be. Reserve `feature` for something genuinely new that a
   * user could not do before.
   */
  kind?: EntryKind;
  /**
   * Who it's for. Left off = everyone. The page puts each audience under its
   * own heading (For everyone / For captains / For league operators), so a
   * player can skip what isn't theirs. Replaced the `forOperators` tag
   * (2026-12-23): a tag at the end of a sentence was read too late.
   */
  audience?: Audience;
}

/** One release. */
export interface Release {
  /** Semver, or `unreleased` for the block currently being accumulated. */
  version: string;
  /** ISO date; null while unreleased. */
  date: string | null;
  /**
   * The one-liner shown in the "Earlier releases" list.
   *
   * Written by hand alongside the entries. Generating it would give either the
   * first entry — often the least important thing in the release — or a count,
   * which tells nobody anything.
   */
  summary: string;
  entries: ReleaseEntry[];
  /**
   * Set ONLY when a release genuinely changed nothing a user would notice, with
   * the reason. Satisfies the release gate deliberately rather than bypassing
   * it, and leaves a record of why the release was quiet.
   */
  noUserFacingChanges?: string;
}

/** The block the sentinel `version` uses while entries accumulate. */
export const UNRELEASED = 'unreleased';

/**
 * Releases, newest first.
 *
 * The `unreleased` block is always index 0, and its entries are the waiting
 * note files. It is shown on the page but never triggers the "New" marker — users shouldn't be
 * told about something that hasn't shipped.
 */
export const RELEASES: Release[] = [
  {
    version: UNRELEASED,
    date: null,
    summary: '',
    entries: PENDING_ENTRIES,
  },
  // STAMP: new releases are inserted directly below this line. Keep it.
  {
    version: '1.13.0',
    date: '2026-12-13',
    summary: 'A simpler About page, running your own league, a tidier menu, menu favorites, Find a League, the Player Pool, a readable scoreboard in dark mode, double taps, clearer public pages and operator application starts fresh for each account',
    entries: [
      {
        text: 'The About page is easier to read: short, skimmable lists for players, league operators and tournaments instead of one long wall of features.',
        kind: 'improvement',
      },
      {
        text: 'Want to run your own league? "Become a League Operator" now sits at the bottom of the menu and on the Home page, and anyone can read it before signing up. If you\'re not on a team yet, My Teams now tells you how to get on one.',
        kind: 'improvement',
      },
      {
        text: 'The menu is tidier. My Teams and Messages sit at the top, your match right under them, and everything else is tucked into two groups, Extras and Info. Open one, pick a page, and the menu is tidy again when you get there.',
        kind: 'improvement',
      },
      {
        text: 'Tap the star next to any menu item to pin it into Favorites. Your favorites follow you between your phone and your computer.',
        kind: 'feature',
      },
      {
        text: 'Find a League on the Home page now works: search by organization, operator, venue, city or zip, and tap "Add me" to join that league\'s Player Pool. The league operator gets a message from you, with the nights and games you picked.',
        kind: 'feature',
      },
      {
        text: 'League operators have a Player Pool on Organization Settings: everyone who joined or has played for you, with an invite link and QR code to share, and a switch to stop new people finding you in search.',
        kind: 'feature',
        audience: 'operators',
      },
      {
        text: 'My Teams now groups your teams under the league organization that runs them. Tap the name to see the organization, or message its operators. My Teams also has a back arrow to the Home page.',
        kind: 'improvement',
      },
      {
        text: 'In dark mode, the scores and player rows on the scoreboard were nearly white on light team panels and hard to read. The panels now darken with the rest of the screen, so the numbers stand out again.',
        kind: 'fix',
      },
      {
        text: 'A quick double tap could send something twice: a game score, a Confirm or Deny, or a back arrow that went back two pages. Every button now ignores a second tap that comes right after the first, and Save Game, Confirm and Deny also stay locked until the save lands.',
        kind: 'fix',
      },
      {
        text: 'The Learn page now has a header with a back arrow, so you can always get back out (to Home if you\'re not signed in, or My Teams if you are). The Official Rules page now says what\'s on it: the CSI rulebook, searchable, plus your leagues\' house rules when you\'re signed in. Tapping Start Application on Become a League Operator before signing in now explains that you need an account first. Whether you sign in or create a new account, you land right back on the application when you\'re done. The pricing on Become a League Operator and the Pricing page now shows what the cost is as a share of the prize pool (about 2 to 4%), with two worked examples and the math one tap away.',
        kind: 'fix',
      },
      {
        text: 'If your connection drops while saving or locking a lineup, the app now says it couldn\'t reach the server, instead of wrongly saying you\'re not a member of the team.',
        kind: 'fix',
      },
      {
        text: 'A match no longer shows as live when only one team has locked its lineup, and a live scoreboard that can\'t load now says why instead of spinning.',
        kind: 'fix',
      },
      {
        text: 'Starting a league operator application on a computer someone else had used could open their half-finished application, on their step and with their answers. Saved progress now belongs to the account that saved it, so a new account always starts at step 1 with a blank form.',
        kind: 'fix',
      },
      {
        text: 'In dark mode the scoreboard\'s numbers and names turned nearly white on the light team panels and were hard to read. They\'re dark and readable now, on the tiebreaker score too.',
        kind: 'fix',
      },
      {
        text: 'The Verify Scores button at the end of a match now shows only to players on the two teams. Anyone else watching still sees whether each team has verified.',
        kind: 'fix',
      },
      {
        text: 'The home team\'s team bonus no longer applies in playoff matches, and the lineup screen now always shows the same bonus that sets the race.',
        kind: 'fix',
      },
      {
        text: 'When a match ended in a tie, one team could get stuck on the scoring screen instead of moving to the tiebreaker lineup, and refreshing didn\'t help. Both teams now go to the tiebreaker lineup.',
        kind: 'fix',
      },
      {
        text: 'Opening What\'s New from the menu left you on a page with no menu or bottom bar to get back. They\'re there now.',
        kind: 'fix',
      },
    ],
  },
  {
    version: '1.12.0',
    date: '2026-10-31',
    summary: 'My Stats, fairer tiebreakers and standings, and a batch of fixes',
    entries: [
      {
        text: 'Setting your tiebreaker order is simpler. The order starts empty, the list only has the players who played the match, and anyone on the team can set it, not just the captain. Your match lineup stays locked the whole time.',
        kind: 'improvement',
      },
      {
        text: 'If your team changed its order for a tiebreaker and won, some of the winners were not getting that win counted toward their handicap. Every player on the winning side now gets credit, whatever order you played in.',
        kind: 'fix',
      },
      {
        text: 'Tiebreaker games now keep their real results. Before, all three were recorded as wins for the team that won the tiebreaker, even a game they lost or never played.',
        kind: 'fix',
      },
      {
        text: 'Standings points were being scored wrong this season. When a tie was possible, the winning team got one point less than the league scoresheet gives — and a tiebreaker could make it worse, even leaving a win at −1. Every completed match has been rescored to match the scoresheet, and new matches score correctly. Nobody’s wins or games changed.',
        kind: 'fix',
      },
      {
        text: 'Tap a team name almost anywhere now — the standings, your schedule, a match result, the season sign-up page, another player\u2019s profile — and you\u2019ll see who is on that team. It only worked in a handful of places before.',
        kind: 'improvement',
      },
      {
        text: 'Blue text means you can tap it. Two places were breaking that promise, so on your schedule the team that is yours now says \u201c\u00b7 Your team\u201d in words, and on a match result the winner is shown by its badge and border instead of by the colour of the name.',
        kind: 'fix',
      },
      {
        text: 'If an organiser added you to a tournament after it had already started, the tournament page stopped recognising you. Your name disappeared from it, and typing it back in was refused — all while you were in the bracket playing matches. You now appear on the sign-up list like everybody else, spelled the way you typed it.',
        kind: 'fix',
      },
      {
        text: 'My Stats is real now. Every game you have played is in there: who you played, where, which table, whether you won, and how the game ended. It goes back over everything already recorded, so there is history to look at from day one.',
        kind: 'feature',
      },
      {
        text: 'It splits how games ended BOTH ways — not just the break and runs you made, but the ones that beat you. Two players can have the same win-loss record and be nothing alike, and this is where you see it.',
        kind: 'feature',
      },
      {
        text: 'Filter it however you like: one opponent, one venue, one table, bar box or big table, 8-ball only, or opponents in a handicap range. The totals recalculate as you go, so "my record on table 2" really is your record on table 2.',
        kind: 'feature',
      },
      {
        text: 'Scoring an 8-ball game now has an "Early 8" box. Tick it when the game ended because someone put the 8 down early. It goes on the record like a break and run does, so it can be counted later instead of just being remembered.',
        kind: 'feature',
      },
      {
        text: 'Fair warning: the My Stats page is brand new and has barely been tested against real games — it is going out to you to be tried properly. If a number looks wrong, or you want it to answer something it cannot, please say so. Tell your league operator, and it will get looked at.',
        kind: 'improvement',
      },
      {
        text: 'Top Shooters, Team Stats, Feats and My Stats were quietly leaving games out. Once a season passes about a thousand games, the app was only reading the first thousand and adding up whatever it got — so if one of your games fell outside that, it was missing from your record and you were never told. It now reads all of them. If your record has ever looked short, it is worth another look.',
        kind: 'fix',
      },
      {
        text: 'Blocking someone from Messages didn\u2019t work \u2014 the block was refused every time. It works now.',
        kind: 'fix',
      },
      {
        text: 'Opening a player invite that had already been used, cancelled or turned down always said \u201cInvite Expired\u201d \u2014 with a blank where the team name should be. It now tells you what actually happened to the invite.',
        kind: 'fix',
      },
      {
        text: 'The \u201cno profanity in team names\u201d setting stopped doing anything back in April \u2014 team names were never checked, whatever it was set to. It works again: if your league has it switched on, a team name with bad language is now refused.',
        kind: 'fix',
        audience: 'operators',
      },
      {
        text: 'Setting up a league\u2019s first season on a different night than you picked for the league offers to move the league to that night. Saying yes always failed with an error. It works now.',
        kind: 'fix',
        audience: 'operators',
      },
      {
        text: 'The language filter in your settings is now your choice, whatever your age. It was locked on for players under 18, and anyone without a birth date on their profile got an error every time they tried to change it.',
        kind: 'fix',
      },
      {
        text: 'Opening a player\u2019s details in Player Management listed their leagues without the night they play on. The night is back.',
        kind: 'fix',
        audience: 'operators',
      },
      {
        text: 'Starting a new message showed people you\u2019d blocked, even though they were meant to be left out. It also kept reloading the whole list of players the entire time the window was open, which could make it sluggish. Both are fixed.',
        kind: 'fix',
      },
    ],
  },
  {
    version: '1.9.0',
    date: '2026-09-06',
    summary:
      'Message notifications on your phone, tournament brackets, and an update button that works',
    entries: [
      {
        text: 'Tournaments: run a single or double elimination bracket for a week off or a special event. Add names, tap the winners, and share a link so anyone can follow along live. It’s free and it doesn’t need a league.',
        kind: 'feature',
      },
      {
        text: 'Players can put themselves in your tournament. Print the QR code, stick it on the wall, and anyone who scans it is added to a waiting list you approve from. No account needed \u2014 they can just type a name.',
        kind: 'feature',
      },
      {
        text: 'Scan the code and you get the tournament\u2019s own page: who\u2019s in, who\u2019s still waiting, and what you\u2019re playing. It updates itself while you stand there, and the bracket appears on it once the organiser starts.',
        kind: 'feature',
      },
      {
        text: 'Everyone you\u2019ve run a tournament with is remembered, so next time they\u2019re one tap away instead of retyped \u2014 including the regulars who don\u2019t use the app. You can drop anyone from that list whenever you like.',
        kind: 'feature',
        audience: 'operators',
      },
      {
        text: 'Someone turn up after you started? If a bye hasn\u2019t been used yet, you can put them in it \u2014 the player with the bye then plays that round instead of sitting it out. Included with any paid tournament.',
        kind: 'feature',
        audience: 'operators',
      },
      {
        text: 'Byes now show on the bracket. If you get a bye in the first round it says so, instead of your name quietly appearing in round two with no explanation.',
        kind: 'improvement',
      },
      {
        text: 'Running a tournament, you can now search for a player by name or player number and add them, instead of retyping a name you know we already have.',
        kind: 'feature',
        audience: 'operators',
      },
      {
        text: 'Tournaments you\u2019ve joined now show up on your Tournaments page, so you can get back to one without hunting down the QR code again.',
        kind: 'fix',
      },
      {
        text: 'The paid tournament extras are switched on but nobody is being charged for them yet. Cards aren\u2019t checked and no money is taken \u2014 the price you see is a placeholder while we finish the payment side. Use them free in the meantime.',
        kind: 'improvement',
      },
      {
        text: 'Messages can now reach your phone even when the app is closed. Tap the notification and it opens straight to that conversation.',
        kind: 'feature',
      },
      {
        text: 'You decide what comes through. Set quiet hours so nothing arrives overnight, pick a default for each kind of chat, and mute any single conversation on its own.',
        kind: 'feature',
      },
      {
        text: 'A busy group chat notifies you once and then stays quiet for a few minutes, instead of buzzing for every message. Direct messages always come through.',
        kind: 'feature',
      },
      {
        text: 'It won’t buzz for a conversation you’re already reading, and it won’t go off repeatedly for a chat you’ve just checked.',
        kind: 'improvement',
      },
      {
        text: 'The Update button works properly now, and shows you it’s working.',
        kind: 'fix',
      },
      {
        text: 'In a direct message the other person\u2019s name stays at the top instead of scrolling away, and it\u2019s no longer repeated above every single message.',
        kind: 'improvement',
      },
      {
        text: 'You can see which version of the app you’re running at the bottom of this page. Worth knowing if something looks wrong and you want to tell us about it.',
        kind: 'improvement',
      },
      {
        text: 'This "What’s New" page. From now on you can see what we’ve changed and when, and look back through earlier releases.',
        kind: 'feature',
      },
      {
        text: 'Editing a player’s email address could stop working. If you changed it, changed it back, then changed it again, the save would fail with an error. You can now edit an email as often as you like.',
        kind: 'fix',
      },
    ],
  },
];
