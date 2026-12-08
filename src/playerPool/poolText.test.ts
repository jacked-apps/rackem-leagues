/**
 * @fileoverview The "leagues running" words on Find a League's starting list (poolText.ts):
 * none says "No leagues running yet", one is singular, more are plural.
 */

import { describe, it, expect } from 'vitest';
import { leagueCountText } from './poolText';

describe('leagueCountText', () => {
  it('says none, one and many in plain words', () => {
    expect(leagueCountText(0)).toBe('No leagues running yet');
    expect(leagueCountText(1)).toBe('1 league running');
    expect(leagueCountText(4)).toBe('4 leagues running');
  });
});
