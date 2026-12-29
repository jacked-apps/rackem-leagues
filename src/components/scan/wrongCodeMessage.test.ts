/**
 * @fileoverview What the scanner says about a wrong code (Ed 2026-12-29):
 * what was scanned, and what to scan instead.
 */
import { describe, it, expect } from 'vitest';
import { wrongCodeMessage } from './wrongCodeMessage';

describe('wrongCodeMessage', () => {
  it('not ours', () => {
    expect(wrongCodeMessage(null, ['team'])).toBe("That isn't a Rack'em Leagues code.");
  });

  it('looking for a player: says where the player finds their code', () => {
    expect(wrongCodeMessage('team', ['player']))
      .toBe("That's a team code. Scan the player's own code: they open My player code on their profile.");
  });

  it("a player's code where it doesn't belong: a captain scans it", () => {
    expect(wrongCodeMessage('player', ['team', 'organization'])).toBe("That's a player code. A captain scans it from Edit Team.");
  });

  it('otherwise names what to scan', () => {
    expect(wrongCodeMessage('room', ['team', 'organization'])).toBe("That's a room code. Scan a team or organization code instead.");
  });
});
