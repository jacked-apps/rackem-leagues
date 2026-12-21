/**
 * @fileoverview Plan the schedule change when a team JOINS an even league
 * after play has started (scenario F, Ed 2026-12-13). Pure: no database.
 *
 * Adding a team makes the count odd, so a BYE is created too (2 new spots).
 * - Weeks already under way (any match started/settled): the new team is
 *   recorded against the BYE with NO winner and NO points. A late team gets
 *   no free wins; it was told it starts behind.
 * - Each remaining week: one existing match is split. The new team takes
 *   one side's place (it plays that week's "opponent"); the other side (the
 *   "sitter") gets the bye. Every team still plays once a week.
 *
 * Fairness, as even as the schedule allows: every team sits about the same
 * number of times, the new team meets every team about the same number of
 * times, and its home/away games stay balanced. A greedy week-by-week pick
 * was NOT enough (Ed's local test, 2026-12-14: one team sat 4 times, two
 * others once), so this searches: it caps byes per team, meetings per
 * opponent and home/away at the fair share (weeks ÷ teams, rounded up), tries
 * choices week by week, and backs up when a week has no choice under the
 * caps. If no plan fits, the caps loosen by one and it tries again.
 * Among equal choices it prefers splitting a pair that meets more often (it
 * loses a repeat), then a coin flip.
 */

/** A season match, reduced to what the plan needs. */
export interface JoinPlanMatch {
  id: string;
  weekId: string;
  /** The week's date (YYYY-MM-DD); weeks are planned in this order. */
  weekDate: string;
  /** Null for a playoff slot not filled yet. */
  homeTeamId: string | null;
  awayTeamId: string | null;
  /** True when played, under way or settled (never changed). */
  started: boolean;
}

export interface JoinPlan {
  /** Weeks already under way: new team vs BYE, no winner, no points. */
  pastWeekIds: string[];
  /** Matches split: the sitter's place goes to the new team. */
  updates: { matchId: string; weekId: string; homeTeamId: string; awayTeamId: string }[];
  /** The sitter of each split match gets the bye that week. */
  byes: { weekId: string; teamId: string }[];
}

/** One way to fit the new team into a week. */
interface Choice { m: JoinPlanMatch; sitter: string; opponent: string; sitterIsHome: boolean }

/** Search steps per cap level before loosening the caps (keeps it instant). */
const STEP_BUDGET = 50_000;

/**
 * @param matches - Every match of the season
 * @param newTeamId - The team joining
 * @param random - Coin flip for the last tiebreak (injectable for tests)
 */
export function planLateJoin(matches: JoinPlanMatch[], newTeamId: string, random: () => number = Math.random): JoinPlan {
  const plan: JoinPlan = { pastWeekIds: [], updates: [], byes: [] };
  const real = matches.filter((m) => m.homeTeamId && m.awayTeamId);
  const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const meets = new Map<string, number>();
  for (const m of real) meets.set(key(m.homeTeamId!, m.awayTeamId!), (meets.get(key(m.homeTeamId!, m.awayTeamId!)) ?? 0) + 1);

  // Weeks in date order: played ones are recorded, the rest need a choice.
  const weekIds = [...new Map([...real].sort((a, b) => a.weekDate.localeCompare(b.weekDate)).map((m) => [m.weekId, m.weekId])).keys()];
  const open: { weekId: string; choices: Choice[] }[] = [];
  for (const weekId of weekIds) {
    const inWeek = real.filter((m) => m.weekId === weekId);
    if (inWeek.some((m) => m.started)) { plan.pastWeekIds.push(weekId); continue; }
    const choices = inWeek.flatMap((m) => [true, false].map((sitterIsHome) => ({
      m, sitterIsHome,
      sitter: sitterIsHome ? m.homeTeamId! : m.awayTeamId!,
      opponent: sitterIsHome ? m.awayTeamId! : m.homeTeamId!,
    })));
    // Split pairs that meet most often first; coin flip among the rest.
    const flip = new Map(choices.map((c) => [c, random()]));
    choices.sort((a, b) => (meets.get(key(b.m.homeTeamId!, b.m.awayTeamId!)) ?? 0) - (meets.get(key(a.m.homeTeamId!, a.m.awayTeamId!)) ?? 0) || flip.get(a)! - flip.get(b)!);
    open.push({ weekId, choices });
  }

  const teamCount = new Set(real.flatMap((m) => [m.homeTeamId!, m.awayTeamId!])).size || 1;
  const picks = search(open, teamCount);
  picks.forEach((c, i) => {
    const weekId = open[i].weekId;
    plan.updates.push({
      matchId: c.m.id,
      weekId,
      homeTeamId: c.sitterIsHome ? newTeamId : c.opponent,
      awayTeamId: c.sitterIsHome ? c.opponent : newTeamId,
    });
    plan.byes.push({ weekId, teamId: c.sitter });
  });
  return plan;
}

/**
 * One choice per open week, as even as possible (see file header). Loosens
 * the caps until a plan fits; with caps at the number of weeks every choice
 * is allowed, so it always ends with a plan.
 */
function search(open: { choices: Choice[] }[], teamCount: number): Choice[] {
  const weeks = open.length;
  for (let slack = 0; slack <= weeks; slack++) {
    const capTeam = Math.ceil(weeks / teamCount) + slack;
    const capSide = Math.ceil(weeks / 2) + slack;
    const sat = new Map<string, number>();
    const met = new Map<string, number>();
    const side = { home: 0, away: 0 };
    const picks: Choice[] = [];
    let steps = 0;

    const place = (i: number): boolean => {
      if (i === weeks) return true;
      if (++steps > STEP_BUDGET) return false;
      // Least-used sitter and opponent first, so the even plan is found fast.
      const ok = open[i].choices
        .filter((c) => (sat.get(c.sitter) ?? 0) < capTeam && (met.get(c.opponent) ?? 0) < capTeam
          && (c.sitterIsHome ? side.home : side.away) < capSide)
        .map((c, order) => ({ c, order, load: (sat.get(c.sitter) ?? 0) + (met.get(c.opponent) ?? 0) }))
        .sort((a, b) => a.load - b.load || a.order - b.order);
      for (const { c } of ok) {
        sat.set(c.sitter, (sat.get(c.sitter) ?? 0) + 1);
        met.set(c.opponent, (met.get(c.opponent) ?? 0) + 1);
        if (c.sitterIsHome) side.home++; else side.away++;
        picks.push(c);
        if (place(i + 1)) return true;
        picks.pop();
        sat.set(c.sitter, sat.get(c.sitter)! - 1);
        met.set(c.opponent, met.get(c.opponent)! - 1);
        if (c.sitterIsHome) side.home--; else side.away--;
        if (steps > STEP_BUDGET) return false;
      }
      return false;
    };
    if (place(0)) return picks;
  }
  return [];
}
