/**
 * @fileoverview "BYE" is reserved for the BYE row: filling a BYE starts with a
 * normal default name, and a real team can't be saved as "BYE" (Ed 2026-12-13).
 */

import { describe, it, expect } from 'vitest';
import { initialTeamName, reservedNameError } from './teamNameRules';

describe('team name rules', () => {
  it('filling the BYE starts with the next default name, not "BYE"', () => {
    expect(initialTeamName('BYE', 'Team 8')).toBe('Team 8');
  });

  it('a real team keeps its name; adding starts with the default', () => {
    expect(initialTeamName('Sharks', 'Team 8')).toBe('Sharks');
    expect(initialTeamName(undefined, 'Team 8')).toBe('Team 8');
  });

  it('"BYE" in any case or spacing is refused; a name containing it is fine', () => {
    expect(reservedNameError('BYE')).toMatch(/reserved/);
    expect(reservedNameError(' bye ')).toMatch(/reserved/);
    expect(reservedNameError('Bye Bye Birdies')).toBeNull();
    expect(reservedNameError('Team 8')).toBeNull();
  });
});

describe('season-wide name checks (Ed 2026-12-14)', () => {
  it('the suggested name skips names used by any team, withdrawn included, any case', async () => {
    const { nextDefaultTeamName } = await import('./teamNameRules');
    // Teams 1-4 listed; "team 5" is withdrawn but still in the season.
    expect(nextDefaultTeamName(['Team 1', 'Team 2', 'Team 3', 'Team 4', 'team 5'])).toBe('Team 6');
    expect(nextDefaultTeamName([])).toBe('Team 1');
  });

  it("a name another team uses is refused; a team keeping its own name is fine", async () => {
    const { duplicateNameError } = await import('./teamNameRules');
    const season = [{ id: 't5', name: 'Team 5' }, { id: 't1', name: 'Sharks' }];
    expect(duplicateNameError(' team 5 ', season)).toMatch(/already has that name/);
    expect(duplicateNameError('Sharks', season, 't1')).toBeNull(); // editing Sharks itself
    expect(duplicateNameError('Team 6', season)).toBeNull();
  });
});
