/**
 * @fileoverview What the operator reads when Change Start Date fails.
 * A real failure gets the apology with its code (SCH-01 / SCH-02) and the
 * technical step for the Copy text; an expected refusal gets a plain sentence
 * and no code. (The database behaviour itself is covered by
 * src/__tests__/database/applySeasonStartChange.db.test.ts.)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const weeksResult = vi.fn();
const rpc = vi.fn();
vi.mock('@/supabaseClient', () => ({
  supabase: {
    from: () => ({ select: () => ({ eq: () => weeksResult() }) }),
    rpc: (...a: unknown[]) => rpc(...a),
  },
}));
vi.mock('@/utils/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn() } }));

import { applySeasonStartChange } from './applySeasonStartChange';

// One Wednesday week far in the future, so any later Wednesday is a valid move.
const WEEKS = [{ id: 'w1', scheduled_date: '2046-07-04', week_name: 'Week 1', week_type: 'regular', notes: null }];

describe('applySeasonStartChange messages', () => {
  beforeEach(() => {
    weeksResult.mockReset();
    rpc.mockReset();
  });

  it('loading the schedule fails: apology with SCH-01', async () => {
    weeksResult.mockResolvedValue({ data: null, error: { message: 'connection refused' } });
    const r = await applySeasonStartChange('s1', '2046-07-11');
    expect(r).toMatchObject({
      success: false,
      error:
        'Sorry, we ran into a problem changing the start date (code SCH-01). Nothing was changed. Please try again, or contact us to report the problem.',
      errorCode: 'SCH-01',
    });
    expect(r.detail).toMatch(/connection refused/);
  });

  it('the database step fails: apology with SCH-02, step in the detail', async () => {
    weeksResult.mockResolvedValue({ data: WEEKS, error: null });
    rpc.mockResolvedValue({
      error: {
        message: 'START_STEP_FAILED: failed while landing week dates',
        details: 'step=landing week dates; sqlstate=23505; error=duplicate key',
      },
    });
    const r = await applySeasonStartChange('s1', '2046-07-11');
    expect(r.error).toBe(
      'Sorry, we ran into a problem changing the start date (code SCH-02). Nothing was changed. Please try again, or contact us to report the problem.',
    );
    expect(r.errorCode).toBe('SCH-02');
    expect(r.detail).toMatch(/step=landing week dates; sqlstate=23505/);
  });

  it('an expected refusal gets a plain sentence and no code', async () => {
    weeksResult.mockResolvedValue({ data: WEEKS, error: null });
    rpc.mockResolvedValue({ error: { message: 'START_GAMES_PLAYED: season s1 has played games' } });
    const r = await applySeasonStartChange('s1', '2046-07-11');
    expect(r.error).toMatch(/^Games have already been played/);
    expect(r.errorCode).toBeUndefined();
  });
});
