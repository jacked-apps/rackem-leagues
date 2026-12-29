/**
 * @fileoverview The staging-only gate on leaving the pool while on a team
 * (docs/list/2026-12-29-gated-leave-pool-teams.md).
 */
import { describe, it, expect } from 'vitest';
import { showLeaveOption } from './leaveGate';

const team = [{ team_name: 'Sharks', is_captain: false }];

describe('showLeaveOption', () => {
  it('production: hidden for someone on a current team, shown for someone with none', () => {
    expect(showLeaveOption(team, true)).toBe(false);
    expect(showLeaveOption([], true)).toBe(true);
  });

  it('staging and local: always shown', () => {
    expect(showLeaveOption(team, false)).toBe(true);
  });
});
