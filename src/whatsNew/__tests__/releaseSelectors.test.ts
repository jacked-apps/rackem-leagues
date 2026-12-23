/**
 * @fileoverview Tests for the release lookups.
 *
 * The rules worth pinning are the ones that are easy to get subtly wrong: the
 * "New" marker must never fire for something unreleased, the earlier-releases
 * list must not repeat the release already on screen, and ordering must come
 * from the authored order rather than from comparing version strings — "1.10.0"
 * sorts before "1.9.0" as text.
 */

import { describe, it, expect } from 'vitest';
import {
  groupByAudience,
  groupEntries,
  earlierReleases,
  isReleased,
  latestReleasedVersion,
  releasedVersions,
  resolveRelease,
} from '../releaseSelectors';
import { UNRELEASED, type Release } from '../releases';

const make = (version: string, date: string | null): Release => ({
  version,
  date,
  summary: `summary for ${version}`,
  entries: [{ text: `something changed in ${version}` }],
});

const FIXTURE: Release[] = [
  { ...make(UNRELEASED, null), summary: 'in progress' },
  make('1.10.0', '2026-03-04'),
  make('1.9.0', '2026-02-20'),
  make('1.8.0', '2026-01-30'),
];

describe('isReleased', () => {
  it('excludes the unreleased block', () => {
    expect(isReleased(FIXTURE[0])).toBe(false);
    expect(isReleased(FIXTURE[1])).toBe(true);
  });
});

describe('latestReleasedVersion', () => {
  it('is the newest SHIPPED version, never the unreleased block', () => {
    // The whole point: a user shouldn't get a "New" marker for something that
    // hasn't gone out.
    expect(latestReleasedVersion(FIXTURE)).toBe('1.10.0');
  });

  it('takes authored order, not string comparison', () => {
    // "1.10.0" < "1.9.0" as text. If this ever sorts, it breaks here.
    expect(latestReleasedVersion(FIXTURE)).not.toBe('1.9.0');
  });

  it('is null before anything has shipped', () => {
    expect(latestReleasedVersion([FIXTURE[0]])).toBeNull();
  });
});

describe('resolveRelease', () => {
  it('defaults to the unreleased block while it has entries', () => {
    // On dev and staging that block is the only content there is; an empty
    // page would be worse than showing it.
    expect(resolveRelease(undefined, FIXTURE)?.version).toBe(UNRELEASED);
  });

  it('skips an EMPTY unreleased block and shows the last real release', () => {
    // Stamping a release opens a fresh empty `unreleased` at the top. Without
    // this, everyone who followed the "New" marker on release day would land on
    // a blank "Latest changes" page — on exactly the day they were told to look.
    const justStamped: Release[] = [
      { version: UNRELEASED, date: null, summary: '', entries: [] },
      ...FIXTURE.slice(1),
    ];
    expect(resolveRelease(undefined, justStamped)?.version).toBe('1.10.0');
  });

  it('shows an empty-but-explained release rather than skipping it', () => {
    // A release that deliberately changed nothing user-facing still has
    // something to say, and saying it is the point of the opt-out.
    const quiet: Release[] = [
      {
        version: UNRELEASED,
        date: null,
        summary: '',
        entries: [],
        noUserFacingChanges: 'Behind-the-scenes work only this time.',
      },
      ...FIXTURE.slice(1),
    ];
    expect(resolveRelease(undefined, quiet)?.version).toBe(UNRELEASED);
  });

  it('finds a named version', () => {
    expect(resolveRelease('1.9.0', FIXTURE)?.version).toBe('1.9.0');
  });

  it('falls back rather than failing on an unknown version', () => {
    // A stale link from a support conversation should still land somewhere
    // useful instead of a dead end.
    expect(resolveRelease('9.9.9', FIXTURE)?.version).toBe(UNRELEASED);
  });

  it('returns null when there are no releases at all', () => {
    expect(resolveRelease(undefined, [])).toBeNull();
  });
});

describe('earlierReleases', () => {
  it('lists the other shipped releases, newest first', () => {
    expect(earlierReleases('1.10.0', FIXTURE).map((r) => r.version)).toEqual([
      '1.9.0',
      '1.8.0',
    ]);
  });

  it('excludes the release currently on screen', () => {
    // Listing it under "Earlier releases" while it's open above reads as a
    // duplicate.
    expect(earlierReleases('1.9.0', FIXTURE).map((r) => r.version)).toEqual([
      '1.10.0',
      '1.8.0',
    ]);
  });

  it('never lists the unreleased block — it has no version or date to show', () => {
    const versions = earlierReleases(UNRELEASED, FIXTURE).map((r) => r.version);
    expect(versions).not.toContain(UNRELEASED);
    expect(versions).toEqual(['1.10.0', '1.9.0', '1.8.0']);
  });

  it('is empty when nothing has shipped, so no empty heading renders', () => {
    expect(earlierReleases(UNRELEASED, [FIXTURE[0]])).toEqual([]);
  });
});

describe('releasedVersions', () => {
  it('drops the unreleased block and preserves order', () => {
    expect(releasedVersions(FIXTURE).map((r) => r.version)).toEqual([
      '1.10.0',
      '1.9.0',
      '1.8.0',
    ]);
  });
});

describe('groupEntries', () => {
  const entries = [
    { text: 'a fix', kind: 'fix' as const },
    { text: 'a feature', kind: 'feature' as const },
    { text: 'an improvement', kind: 'improvement' as const },
    { text: 'another feature', kind: 'feature' as const },
  ];

  it('puts New first and Fixed last', () => {
    // A big feature buried between two small fixes gets missed.
    expect(groupEntries(entries).map((g) => g.heading)).toEqual([
      'New',
      'Improved',
      'Fixed',
    ]);
  });

  it('keeps authored order within a group', () => {
    // That order is the writer's judgement about what matters most; no
    // automatic rule beats it.
    const features = groupEntries(entries)[0].entries.map((e) => e.text);
    expect(features).toEqual(['a feature', 'another feature']);
  });

  it('treats an untagged entry as an improvement rather than dropping it', () => {
    // An entry must never vanish from the page because someone omitted a field.
    const groups = groupEntries([{ text: 'no kind given' }]);
    expect(groups).toHaveLength(1);
    expect(groups[0].heading).toBe('Improved');
    expect(groups[0].entries[0].text).toBe('no kind given');
  });

  it('drops empty groups so no bare heading renders', () => {
    const groups = groupEntries([{ text: 'only a fix', kind: 'fix' }]);
    expect(groups.map((g) => g.heading)).toEqual(['Fixed']);
  });

  it('returns nothing for no entries', () => {
    expect(groupEntries([])).toEqual([]);
  });
});

describe('groupByAudience', () => {
  // The rule (Ed 2026-12-23): a reader assumes every note is something they
  // can do, so notes sit under who they're for: everyone, then captains, then
  // league operators. No audience = everyone.
  it('files each entry under its audience, in page order, then by kind', () => {
    const groups = groupByAudience([
      { text: 'LO fix', kind: 'fix', audience: 'operators' },
      { text: 'for all' },
      { text: 'captain new', kind: 'feature', audience: 'captains' },
      { text: 'LO new', kind: 'feature', audience: 'operators' },
    ]);
    expect(groups.map((g) => g.heading)).toEqual(['For everyone', 'For captains', 'For league operators']);
    expect(groups[0].groups.flatMap((k) => k.entries.map((e) => e.text))).toEqual(['for all']);
    expect(groups[1].groups.flatMap((k) => k.entries.map((e) => e.text))).toEqual(['captain new']);
    expect(groups[2].groups.map((k) => [k.heading, k.entries.map((e) => e.text)])).toEqual([
      ['New', ['LO new']],
      ['Fixed', ['LO fix']],
    ]);
  });

  it('drops an audience with nothing in it', () => {
    expect(groupByAudience([{ text: 'only operators', audience: 'operators' }]).map((g) => g.heading))
      .toEqual(['For league operators']);
  });
});
