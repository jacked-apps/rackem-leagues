/**
 * @fileoverview Player Pool words (poolText.ts): the "leagues running" line on
 * Find a League, a running league's name with its division, and the league
 * operators by name. (How picked nights and games read in the "I joined"
 * message is built in SQL and tested in playerPool.db.test.ts.)
 */

import { describe, it, expect } from 'vitest';
import { leagueCountText, leagueLabel, operatorNames } from './poolText';

describe('leagueCountText', () => {
  it('says none, one and many in plain words', () => {
    expect(leagueCountText(0)).toBe('No leagues running yet');
    expect(leagueCountText(1)).toBe('1 league running');
    expect(leagueCountText(4)).toBe('4 leagues running');
  });
});

describe('leagueLabel', () => {
  it('names a league by night and game, with its division when it has one', () => {
    expect(leagueLabel({ day_of_week: 'sunday', game_type: 'nine_ball', division: null })).toBe('Sunday 9-ball');
    expect(leagueLabel({ day_of_week: 'tuesday', game_type: 'eight_ball', division: 'A' })).toBe('Tuesday 8-ball (A)');
    expect(leagueLabel({ day_of_week: 'tuesday', game_type: 'eight_ball', division: ' ' })).toBe('Tuesday 8-ball');
  });
});

describe('operatorNames', () => {
  it('names one, two or three operators naturally, and falls back when there are none', () => {
    expect(operatorNames([])).toBe('the league operator');
    expect(operatorNames(['Mike Smith'])).toBe('Mike Smith');
    expect(operatorNames(['Mike Smith', 'Ann Lee'])).toBe('Mike Smith and Ann Lee');
    expect(operatorNames(['Mike Smith', 'Ann Lee', 'Joe Park'])).toBe('Mike Smith, Ann Lee and Joe Park');
  });
});
