/**
 * @fileoverview Reading a scanned QR (Ed 2026-12-29): each of our links is
 * one kind of code with its key; another copy of the site is still ours
 * (opened there); anything else is not ours.
 */
import { describe, it, expect } from 'vitest';
import { readCode } from './readCode';

const HERE = 'https://staging.rackemleagues.com';
const at = (path: string) => `${HERE}${path}`;

describe('readCode', () => {
  it('names the kind and key of each code', () => {
    expect(readCode(at('/join/t1'), HERE)).toEqual({ kind: 'team', key: 't1', path: '/join/t1' });
    expect(readCode(at('/pool/join/o1'), HERE)).toMatchObject({ kind: 'organization', key: 'o1' });
    expect(readCode(at('/brackets/join/b1'), HERE)).toMatchObject({ kind: 'tournament', key: 'b1' });
    expect(readCode(at('/rooms/join/r1'), HERE)).toMatchObject({ kind: 'room', key: 'r1' });
    expect(readCode(at('/player-code/p1'), HERE)).toMatchObject({ kind: 'player', key: 'p1' });
    expect(readCode(at('/claim-player?claim=m1&token=k1'), HERE))
      .toMatchObject({ kind: 'player', key: 'k1', path: '/claim-player?claim=m1&token=k1' });
    expect(readCode(at('/'), HERE)).toMatchObject({ kind: 'website', key: '' });
  });

  it('a code from the live site, scanned on staging, is ours and opens there', () => {
    expect(readCode('https://rackemleagues.com/join/abc', HERE))
      .toEqual({ kind: 'team', key: 'abc', path: '/join/abc', otherSiteUrl: 'https://rackemleagues.com/join/abc' });
  });

  it('anything else is not ours', () => {
    for (const text of [
      'https://evil.example/join/abc',
      'https://rackemleagues.com.evil.example/join/abc',
      'http://rackemleagues.com/join/abc',
      'javascript:alert(1)',
      'just some text',
    ]) expect(readCode(text, HERE)).toBeNull();
  });
});
