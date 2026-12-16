// RK-42: the team page's right column: when it is drawn, the "Last game" card (read from one fixed game's data) and a
// player's last 5 games he played.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lastGameCard, lastPlayedGames, notPlayedIn, sideColumnWidth, SIDE } from '../src/domain/sideColumn.ts';
import { chartLayout } from '../src/domain/chartLayout.ts';
import type { Game, PlayerGame } from '../src/domain/types.ts';

const file = (season: string, id: string) => JSON.parse(readFileSync(join(import.meta.dirname, '..', 'data', season, 'games', `${id}.json`), 'utf8')) as Game;

describe('sideColumnWidth (RK-42)', () => {
  it('never on a phone, never without room beside the chart and its squares', () => {
    expect(sideColumnWidth(1888, 230, 24, true)).toBeNull();
    expect(sideColumnWidth(1248, 230, 10, false)).toBeNull(); // 1,280 px window
    expect(sideColumnWidth(1504, 230, 10, false)).toBeNull(); // 1,536 px window: the chart + 360 do not fit
  });
  it('a 1,920 px window with 24 games: drawn, at most SIDE.maxWidth wide', () => {
    expect(sideColumnWidth(1888, 230, 24, false)).toBe(SIDE.maxWidth);
  });
  it('what is left for the chart holds it and its squares on one line', () => {
    for (const left of [230, 297, 340])
      for (const games of [5, 10, 27, 40]) {
        const w = sideColumnWidth(1888, left, games, false);
        if (w === null) continue;
        const main = 1888 - w - SIDE.gap;
        expect(chartLayout(main, left, games, false).perLine, `${left} px names, ${games} games`).toBe(games);
      }
  });
  it('the squares on one line come first: a long season leaves no room', () => {
    expect(sideColumnWidth(1888, 297, 82, false)).toBeNull();
  });
});

describe('lastGameCard (RK-42): ORL 133–101 PHI, Dec 14, 2026 (0022600357)', () => {
  const g = file('2026-27', '0022600357');
  const older = { ...g, id: '0022600300', date: '2026-12-01' };
  const card = lastGameCard([older, g], 'ORL', '2026-27')!;
  it('the latest game, home, the score and the win', () => {
    expect(card.game.id).toBe('0022600357');
    expect([card.home, card.opp, card.own, card.their, card.won]).toEqual([true, 'PHI', 133, 101, true]);
  });
  it('the five on the court at the end of the 4th quarter', () => {
    expect(card.closers.map((p) => p.name).sort()).toEqual(['Alex Morales', 'Colin Castleton', 'Jamal Cain', 'Jase Richardson', 'Jevon Carter']);
  });
  it('who did not play, with the box score reason', () => {
    const out = notPlayedIn(g, 'ORL');
    expect(out.map((p) => p.name).sort()).toEqual(['Franz Wagner', 'Izaiyah Nelson', 'Jonathan Isaac', 'Noah Penda', 'Paolo Banchero']);
    expect(out.find((p) => p.name === 'Franz Wagner')).toMatchObject({ tag: 'OUT – injury/illness', detail: 'Left Ankle Sprain' });
  });
  it('another season: no card', () => {
    expect(lastGameCard([g], 'ORL', '2025-26')).toBeNull();
  });
});

describe('lastPlayedGames (RK-42)', () => {
  const pg = (over: Partial<PlayerGame>): PlayerGame => ({ id: 7, name: 'A', team: 'SAS', starter: true, played: true, min: 0, pts: 0, reb: 0, ast: 0, pf: 0, pm: 0, stints: [[0, 600, 0]], ...over });
  const game = (n: number, p: PlayerGame): Game =>
    ({ id: `00226000${String(n).padStart(2, '0')}`, date: `2026-11-${String(n).padStart(2, '0')}`, home: { tri: 'SAS' }, away: { tri: 'LAL' }, players: [p] }) as unknown as Game;
  const games = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => game(n, pg(n === 7 || n === 5 ? { played: false, stints: [] } : {})));
  it('newest first, games he missed skipped', () => {
    expect(lastPlayedGames(games, 'SAS', '2026-27', 7).map((g) => g.date.slice(8))).toEqual(['08', '06', '04', '03', '02']);
  });
  it('fewer than 5 played: all of them', () => {
    expect(lastPlayedGames(games.slice(0, 3), 'SAS', '2026-27', 7)).toHaveLength(3);
    expect(lastPlayedGames(games, 'SAS', '2026-27', 99)).toEqual([]);
  });
});
