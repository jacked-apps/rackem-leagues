/**
 * @fileoverview planLateJoin: a team joins a 6-team league after 3 of 10
 * weeks (scenario F, Ed 2026-12-13). Expected results come from the rules:
 * no free wins for weeks already played; every remaining week every team
 * plays exactly once (or has the bye); the new team meets everyone before
 * anyone twice; byes are spread evenly; its home/away stays balanced.
 */

import { describe, it, expect } from 'vitest';
import { planLateJoin, type JoinPlanMatch } from './planLateJoin';

const TEAMS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** A 6-team circle schedule for `weeks` weeks; the first `played` weeks are started. */
function season(weeks: number, played: number): JoinPlanMatch[] {
  const out: JoinPlanMatch[] = [];
  const rot = TEAMS.slice(1);
  for (let w = 0; w < weeks; w++) {
    const ring = [TEAMS[0], ...rot.slice(w % 5), ...rot.slice(0, w % 5)];
    for (let i = 0; i < 3; i++) {
      const [h, a] = w % 2 ? [ring[5 - i], ring[i]] : [ring[i], ring[5 - i]];
      out.push({ id: `w${w}m${i}`, weekId: `w${w}`, weekDate: `2027-01-${String(w + 10)}`, homeTeamId: h, awayTeamId: a, started: w < played });
    }
  }
  return out;
}
const fixed = () => 0.5;

describe('planLateJoin', () => {
  const matches = season(10, 3);
  const plan = planLateJoin(matches, 'N', fixed);

  it('weeks already played get "new team vs BYE" (no free wins), and are not changed', () => {
    expect(plan.pastWeekIds).toEqual(['w0', 'w1', 'w2']);
    const touched = new Set(plan.updates.map((u) => u.matchId));
    expect(matches.filter((m) => m.started).some((m) => touched.has(m.id))).toBe(false);
  });

  it('every remaining week: the new team plays once, one team sits, everyone else plays once', () => {
    for (let w = 3; w < 10; w++) {
      const weekId = `w${w}`;
      const ups = plan.updates.filter((u) => u.weekId === weekId);
      const byes = plan.byes.filter((b) => b.weekId === weekId);
      expect(ups).toHaveLength(1);
      expect(byes).toHaveLength(1);
      const rows = matches.filter((m) => m.weekId === weekId).map((m) => {
        const u = ups.find((x) => x.matchId === m.id);
        return u ? [u.homeTeamId, u.awayTeamId] : [m.homeTeamId!, m.awayTeamId!];
      });
      const seen = [...rows.flat(), byes[0].teamId].sort();
      expect(seen).toEqual([...TEAMS, 'N'].sort());
    }
  });

  it('the new team meets every team once before anyone twice', () => {
    const met = new Map<string, number>();
    for (const u of plan.updates) {
      const opp = u.homeTeamId === 'N' ? u.awayTeamId : u.homeTeamId;
      met.set(opp, (met.get(opp) ?? 0) + 1);
    }
    expect(TEAMS.every((t) => (met.get(t) ?? 0) >= 1)).toBe(true); // 7 weeks, 6 teams
    expect(Math.max(...met.values())).toBe(2);
  });

  it('byes are spread: nobody sits twice until everyone has sat once', () => {
    const sat = new Map<string, number>();
    for (const b of plan.byes) sat.set(b.teamId, (sat.get(b.teamId) ?? 0) + 1);
    expect(TEAMS.every((t) => (sat.get(t) ?? 0) >= 1)).toBe(true);
    expect(Math.max(...sat.values())).toBe(2);
  });

  it("the new team's home and away stay within one of each other", () => {
    const home = plan.updates.filter((u) => u.homeTeamId === 'N').length;
    expect(Math.abs(home - (plan.updates.length - home))).toBeLessThanOrEqual(1);
  });

  it('a week with a makeup still open but other matches played counts as played', () => {
    const m = season(4, 0).map((x) => (x.id === 'w1m0' ? { ...x, started: true } : x));
    const p = planLateJoin(m, 'N', fixed);
    expect(p.pastWeekIds).toEqual(['w1']);
    expect(p.updates.map((u) => u.weekId)).toEqual(['w0', 'w2', 'w3']);
  });

  it('skips playoff slots that have no teams yet', () => {
    const m = [...season(2, 1), { id: 'po', weekId: 'po', weekDate: '2027-03-01', homeTeamId: null, awayTeamId: null, started: false }];
    const p = planLateJoin(m, 'N', fixed);
    expect(p.updates.map((u) => u.weekId)).toEqual(['w1']);
    expect(p.pastWeekIds).toEqual(['w0']);
  });
});
