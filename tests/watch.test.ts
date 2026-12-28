// RK-58: "My players": every player's last game (one file for all), the order of the list, a traded player, the list file.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generatedFile, generatedFiles } from '../scripts/lib/generated.ts';
import { buildLastGames, myLines, q4Words, type LastGame } from '../src/domain/lastGames.ts';
import type { PlayerIndexEntry } from '../src/domain/players.ts';
import { loadSeason, WHOLE_DATA_TIMEOUT } from './data.ts';

const games = loadSeason('2026-27');
const file = buildLastGames(games);
const plays = (g: (typeof games)[number], id: number) => g.players.find((p) => p.id === id && p.played && p.stints.length);

describe('last games', () => {
  it('one line per player: the newest game of his team now, played or missed', () => {
    expect(new Set(file.map((x) => x.id)).size).toBe(file.length);
    for (const x of file) {
      const team = games.filter((g) => g.home.tri === x.team || g.away.tri === x.team);
      expect(x.game).toBe(team.at(-1)!.id);
      const p = plays(team.at(-1)!, x.id);
      expect(!!x.out).toBe(!p);
      if (!p) continue;
      expect(x.min).toBeCloseTo(p.stints.reduce((s, [a, b]) => s + b - a, 0), 3);
      if (team.at(-1)!.periods === 4) expect(x.half![0] + x.half![1]).toBeCloseTo(x.min!, 3);
      for (const [a, b] of x.q4!) expect(a >= 0 && b <= 720 && b > a).toBe(true);
    }
    expect(file.some((x) => x.out)).toBe(true);
  }, WHOLE_DATA_TIMEOUT);

  it('a traded player: his newest team, one line', () => {
    // two real team-mates' games, the first player moved to the other team in the later one
    const [a, b] = [games[0]!, structuredClone(games.find((g) => ![g.home.tri, g.away.tri].some((t) => [games[0]!.home.tri, games[0]!.away.tri].includes(t)))!)];
    const him = a.players.find((p) => p.team === a.home.tri && p.played && p.stints.length)!;
    b.date = '2099-01-01';
    b.players.push({ ...him, team: b.away.tri });
    const lines = buildLastGames([a, b]).filter((x) => x.id === him.id);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ team: b.away.tri, game: b.id, opp: b.home.tri, home: false });
  });

  it('newest game first, then by name; a star with no game this season is kept apart', () => {
    const l = (id: number, name: string, date: string) => ({ id, name, date }) as LastGame;
    const f = [l(1, 'Zed', '2026-12-26'), l(2, 'Abe', '2026-12-20'), l(3, 'Bob', '2026-12-26')];
    const { lines, none } = myLines(f, [2, 9, 1, 3]);
    expect(lines.map((x) => x.id)).toEqual([3, 1, 2]);
    expect(none).toEqual([9]);
  });

  it('the 4th quarter in words', () => {
    expect(q4Words([[0, 290], [538, 720]])).toBe('4th quarter: on the court 12:00 to 7:10, 3:02 to 0:00');
    expect(q4Words([])).toBe('4th quarter: did not play in it');
  });

  it('is made for the private site only, one small file with everyone the search knows', () => {
    const made = generatedFiles('data', '2026-27', true)['2026-27/last.json'] as LastGame[];
    expect(made).toEqual(file);
    expect(generatedFile('data', '2026-27/last.json')).toEqual(file);
    expect(Object.keys(generatedFiles('data', '2026-27'))).not.toContain('2026-27/last.json');
    const ids = new Set(made.map((x) => x.id));
    expect((generatedFile('data', '2026-27/players.json') as PlayerIndexEntry[]).filter((p) => !ids.has(p[0]))).toEqual([]);
    expect(JSON.stringify(made).length).toBeLessThan(200_000);
  }, WHOLE_DATA_TIMEOUT);
});

describe('the stars and the list file', () => {
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear();
    vi.resetModules();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  });

  it('a click adds, a second takes away; a broken value is an empty list', async () => {
    kept.set('rk.watch', '{"no":1}');
    const { stars, toggleStar } = await import('../src/app/watch.ts');
    expect(stars.get()).toEqual([]);
    toggleStar(5);
    toggleStar(7);
    expect(JSON.parse(kept.get('rk.watch')!)).toEqual([7, 5]);
    toggleStar(5);
    expect(stars.get()).toEqual([7]);
  });

  it('export, clear, import gives the stars back; an import takes nothing away; another file changes nothing', async () => {
    const { stars } = await import('../src/app/watch.ts');
    const { exportText, exportWords, importText } = await import('../src/app/myList.ts');
    expect(exportWords()).toBe('nothing yet');
    stars.set([7, 5]);
    expect(exportWords()).toBe('2 starred players');
    const text = exportText();
    stars.set([9]);
    expect(importText(text)).toBe('2 starred players');
    expect(stars.get()).toEqual([9, 7, 5]);
    for (const bad of ['x', '[]', 'null', '{"stars":[1]}']) expect(importText(bad)).toBeNull();
    expect(stars.get()).toEqual([9, 7, 5]);
  });
});
