// RK-40: the private / public switch and the public build's check.

import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IS_PRIVATE, isPrivateSite } from '../src/app/site.ts';
import { findBlocked } from '../scripts/check-public-bundle.ts';

describe('IS_PRIVATE: only the exact setting VITE_SITE=private makes a private build', () => {
  it.each([
    [undefined, false],
    ['', false],
    ['private', true],
    ['public', false],
    ['Private ', false],
    ['PRIVATE', false],
  ])('setting %j → private %s', (setting, want) => expect(isPrivateSite(setting)).toBe(want));
  it('the tests run as a public build (no setting)', () => expect(IS_PRIVATE).toBe(false));
});

describe('the public build check', () => {
  it('finds "hoopsjunkie" in any text file, any case, with or without a space', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rk-bundle-'));
    try {
      mkdirSync(join(dir, 'assets'));
      writeFileSync(join(dir, 'assets', 'a.js'), 'const ok = 1;');
      expect(findBlocked(dir)).toEqual([]);
      writeFileSync(join(dir, 'assets', 'b.js'), 'x="https://hoopsjunkie.io/games"');
      writeFileSync(join(dir, 'c.html'), '<a title="Open on Hoops Junkie">');
      writeFileSync(join(dir, 'd.png'), 'hoopsjunkie'); // not a text file
      expect(findBlocked(dir).map((h) => h.replace(/\\/g, '/')).sort()).toEqual(['assets/b.js: "hoopsjunkie"', 'c.html: "Hoops Junkie"']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
