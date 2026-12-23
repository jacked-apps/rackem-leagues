/**
 * @fileoverview The success screen says what claiming meant for the player,
 * not our bookkeeping (Ed 2026-12-23: "1 team membership, 1 lineup
 * assignment" meant nothing to a player).
 */
import { describe, it, expect } from 'vitest';
import { claimSuccessSentence } from './claimSuccessWords';

describe('claimSuccessSentence', () => {
  it('names the games and lineup spots that moved', () => {
    expect(claimSuccessSentence({ teamsJoined: 1, gamesTransferred: 23, lineupsTransferred: 4 }))
      .toBe('Your 23 games and stats and your lineup spots are yours now.');
    expect(claimSuccessSentence({ teamsJoined: 1, gamesTransferred: 1, lineupsTransferred: 0 }))
      .toBe('Your 1 game and stats are yours now.');
    expect(claimSuccessSentence({ teamsJoined: 1, gamesTransferred: 0, lineupsTransferred: 1 }))
      .toBe('Your lineup spots are yours now.');
  });

  it('with nothing to move, it is about their spot on the team', () => {
    expect(claimSuccessSentence({ teamsJoined: 1, gamesTransferred: 0, lineupsTransferred: 0 }))
      .toBe('Your spot on the team is yours now.');
    expect(claimSuccessSentence(null)).toBe('Your spot on the team is yours now.');
  });
});
