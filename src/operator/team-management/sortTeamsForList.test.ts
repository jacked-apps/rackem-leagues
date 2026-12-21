/**
 * @fileoverview Manage Teams order (Ed 2026-12-13): BYE last, then by name
 * with numbers in number order.
 */

import { describe, it, expect } from 'vitest';
import { sortTeamsForList } from './sortTeamsForList';

const t = (team_name: string, status = 'active') => ({ team_name, status });

describe('sortTeamsForList', () => {
  it('puts the BYE last even when its name sorts first', () => {
    const out = sortTeamsForList([t('BYE', 'bye'), t('Sharks'), t('Aces')]);
    expect(out.map((x) => x.team_name)).toEqual(['Aces', 'Sharks', 'BYE']);
  });

  it('sorts names with numbers in number order, ignoring case', () => {
    const out = sortTeamsForList([t('Team 10'), t('team 2'), t('Team 9'), t('Team 1')]);
    expect(out.map((x) => x.team_name)).toEqual(['Team 1', 'team 2', 'Team 9', 'Team 10']);
  });

  it('does not change the list it was given', () => {
    const input = [t('B'), t('A')];
    sortTeamsForList(input);
    expect(input.map((x) => x.team_name)).toEqual(['B', 'A']);
  });
});
