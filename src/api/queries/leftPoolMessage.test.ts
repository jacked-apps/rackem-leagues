/**
 * @fileoverview The sentence Edit Team shows when a roster includes someone
 * who left the organization's Player Pool (Ed 2026-12-28): names them, names
 * the organization, and says they must rejoin first.
 */
import { describe, it, expect } from 'vitest';
import { leftPoolMessage } from './playerPool';

const org = 'Valley League';

describe('leftPoolMessage', () => {
  it('one player', () => {
    expect(leftPoolMessage([{ name: 'Sam Lee', organization_name: org }]))
      .toBe('Sam Lee left the Valley League Player Pool. They need to rejoin it before they can be added to a team.');
  });

  it('two players are joined with "and"; three or more with commas', () => {
    expect(leftPoolMessage([{ name: 'Sam Lee', organization_name: org }, { name: 'Ann Ko', organization_name: org }]))
      .toBe('Sam Lee and Ann Ko left the Valley League Player Pool. They each need to rejoin it before they can be added to a team.');
    expect(leftPoolMessage(['A B', 'C D', 'E F'].map((name) => ({ name, organization_name: org }))))
      .toMatch(/^A B, C D and E F left the Valley League Player Pool\./);
  });
});
