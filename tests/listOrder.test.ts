// RK-18: the games list is drawn newest first. Real 2025-26 seasons: New York (the Cup final in mid-December) and
// Orlando (two play-in games, then the playoffs), plus the tie rule.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { newestFirst } from '../src/app/listOrder.ts';
import type { GameIndexEntry } from '../src/domain/types.ts';

const index = JSON.parse(readFileSync('data/2025-26/index.json', 'utf8')) as GameIndexEntry[];
const games = (t: string) => index.filter((e) => e.home === t || e.away === t);

describe('newestFirst', () => {
  it('New York 2025-26: latest game first, opener last, the Cup final between its December neighbours', () => {
    const ny = newestFirst(games('NYK'));
    expect(ny).toHaveLength(games('NYK').length);
    for (let i = 1; i < ny.length; i++) expect(ny[i - 1]!.date >= ny[i]!.date).toBe(true);
    const dates = games('NYK').map((e) => e.date).sort();
    expect(ny[0]!.date).toBe(dates.at(-1));
    expect(ny.at(-1)!.date).toBe(dates[0]);
    const i = ny.findIndex((e) => e.id === '0062500001');
    expect(ny[i - 1]!.date > '2025-12-16').toBe(true);
    expect(ny[i + 1]!.date < '2025-12-16').toBe(true);
  });

  it('Orlando 2025-26: playoffs above the play-in, the play-in above the regular season', () => {
    const kinds = newestFirst(games('ORL')).map((e) => e.id.slice(0, 3));
    const first = (k: string) => kinds.indexOf(k);
    const last = (k: string) => kinds.lastIndexOf(k);
    expect(first('005')).toBeGreaterThanOrEqual(0);
    if (kinds.includes('004')) expect(last('004')).toBeLessThan(first('005'));
    expect(last('005')).toBeLessThan(first('002'));
    expect(kinds.at(-1)).toBe('002');
  });

  it('same date: higher game id first; the input is not changed', () => {
    const input = [
      { id: '0022600001', date: '2026-10-21' },
      { id: '0022600010', date: '2026-10-23' },
      { id: '0022600002', date: '2026-10-21' },
    ];
    expect(newestFirst(input).map((g) => g.id)).toEqual(['0022600010', '0022600002', '0022600001']);
    expect(input[0]!.id).toBe('0022600001');
  });
});
