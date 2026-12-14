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
 * Which match, and which side sits, is picked to keep the season fair (in
 * order): the new team meets the team it has met least; the sitter is the
 * team with the fewest byes so far; prefer splitting a pair that meets more
 * often (it loses a repeat); the new team gets the side (home/away) it has
 * had fewer of; then a coin flip.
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
  const newMet = new Map<string, number>();
  const byeCount = new Map<string, number>();
  let newHome = 0;
  let newAway = 0;

  const weeks = [...new Map([...real].sort((a, b) => a.weekDate.localeCompare(b.weekDate)).map((m) => [m.weekId, m.weekId])).keys()];
  for (const weekId of weeks) {
    const inWeek = real.filter((m) => m.weekId === weekId);
    if (inWeek.some((m) => m.started)) { plan.pastWeekIds.push(weekId); continue; }

    // Every (match, which side sits) choice, scored; lowest wins.
    let best: { m: JoinPlanMatch; sitterIsHome: boolean; score: number[] } | null = null;
    for (const m of inWeek) {
      for (const sitterIsHome of [true, false]) {
        const sitter = sitterIsHome ? m.homeTeamId! : m.awayTeamId!;
        const opponent = sitterIsHome ? m.awayTeamId! : m.homeTeamId!;
        const score = [
          newMet.get(opponent) ?? 0,
          byeCount.get(sitter) ?? 0,
          -(meets.get(key(m.homeTeamId!, m.awayTeamId!)) ?? 0),
          sitterIsHome ? newHome - newAway : newAway - newHome, // new team takes the sitter's side
          random(),
        ];
        if (!best || lexLess(score, best.score)) best = { m, sitterIsHome, score };
      }
    }
    if (!best) continue;
    const { m, sitterIsHome } = best;
    const sitter = sitterIsHome ? m.homeTeamId! : m.awayTeamId!;
    const opponent = sitterIsHome ? m.awayTeamId! : m.homeTeamId!;
    plan.updates.push({
      matchId: m.id,
      weekId,
      homeTeamId: sitterIsHome ? newTeamId : opponent,
      awayTeamId: sitterIsHome ? opponent : newTeamId,
    });
    plan.byes.push({ weekId, teamId: sitter });
    newMet.set(opponent, (newMet.get(opponent) ?? 0) + 1);
    byeCount.set(sitter, (byeCount.get(sitter) ?? 0) + 1);
    meets.set(key(m.homeTeamId!, m.awayTeamId!), (meets.get(key(m.homeTeamId!, m.awayTeamId!)) ?? 0) - 1);
    if (sitterIsHome) newHome++;
    else newAway++;
  }
  return plan;
}

/** True when score a comes before score b (compare item by item). */
function lexLess(a: number[], b: number[]): boolean {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] < b[i];
  }
  return false;
}
