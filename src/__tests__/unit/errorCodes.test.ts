/**
 * @fileoverview Error-code rules (src/lib/errorCodes.ts): each code used in
 * the app is listed, each is used at exactly one place (so a pasted code
 * points to one spot), and every listed code is in use. Also: toasts come
 * from '@/lib/toast', never straight from 'sonner', so every error message
 * gets the stay-until-closed + Copy behaviour.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';
import { ERROR_CODES } from '@/lib/errorCodes';

const SRC = join(process.cwd(), 'src');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === '__tests__' ? [] : sourceFiles(full);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

const files = sourceFiles(SRC).map((f) => ({ path: relative(SRC, f).replace(/\\/g, '/'), text: readFileSync(f, 'utf8') }));

/** code → files using it (one entry per use) */
const uses = new Map<string, string[]>();
// lib/toast.ts only shows a code in its usage example.
for (const f of files.filter((x) => x.path !== 'lib/toast.ts')) {
  for (const m of f.text.matchAll(/errorCode: '([A-Z]+-\d+)'/g)) {
    uses.set(m[1], [...(uses.get(m[1]) ?? []), f.path]);
  }
}

describe('error codes', () => {
  it('every code used in the app is listed in errorCodes.ts', () => {
    const unlisted = [...uses.keys()].filter((c) => !(c in ERROR_CODES));
    expect(unlisted).toEqual([]);
  });

  it('each code is used at exactly one place', () => {
    const repeated = [...uses].filter(([, at]) => at.length > 1).map(([c, at]) => `${c}: ${at.join(', ')}`);
    expect(repeated).toEqual([]);
  });

  it('every listed code is in use', () => {
    const unused = Object.keys(ERROR_CODES).filter((c) => !uses.has(c));
    expect(unused).toEqual([]);
  });

  it("toasts come from '@/lib/toast', not straight from 'sonner'", () => {
    const direct = files
      .filter((f) => !['lib/toast.ts', 'components/ui/sonner.tsx'].includes(f.path))
      .filter((f) => /import\s*\{[^}]*\btoast\b[^}]*\}\s*from\s*['"]sonner['"]/.test(f.text))
      .map((f) => f.path);
    expect(direct).toEqual([]);
  });
});
