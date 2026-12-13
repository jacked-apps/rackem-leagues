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
