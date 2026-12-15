// RK-19: busy stretches found in the committed data, and colour helpers, for the desktop and phone pop-up specs.

import { readFileSync } from 'node:fs';
import { scheduleTags, type MergedThreeInFour } from '../src/domain/scheduleTags.ts';
import { TEAM_CODES } from '../src/app/teams.ts';
import type { GameIndexEntry, ScheduleEntry } from '../src/domain/types.ts';

const read = <T>(f: string) => JSON.parse(readFileSync(f, 'utf8')) as T;
export type Found = { team: string; from: string; m: MergedThreeInFour; result: Map<string, 'win' | 'loss'> };

/** The first stretch (team order, then game order) whose games pass `ok`, opened from one of its played games. */
export function findStretch(season: string, ok: (results: ('win' | 'loss' | undefined)[]) => boolean): Found | null {
  const index = new Map(read<GameIndexEntry[]>(`data/${season}/index.json`).map((e) => [e.id, e]));
  const schedule = read<ScheduleEntry[]>(`data/${season}/schedule.json`);
  for (const team of TEAM_CODES) {
    for (const [id, tags] of scheduleTags(schedule, team)) {
      const m = tags.merged;
      if (!m || !index.has(id)) continue;
      const result = new Map<string, 'win' | 'loss'>();
      for (const g of m.games) {
        const e = index.get(g.id);
        if (!e) continue;
        const [us, them] = e.home === team ? [e.hs, e.as] : [e.as, e.hs];
        result.set(g.id, us > them ? 'win' : 'loss');
      }
      if (ok(m.games.map((g) => result.get(g.id)))) return { team, from: id, m, result };
    }
  }
  return null;
}

/** [r, g, b] of a computed colour ("rgb(…)" or "color(srgb …)"). */
export function rgb(c: string): number[] {
  const n = c.match(/[\d.]+/g)!.map(Number);
  return c.startsWith('color(') ? n.slice(0, 3).map((x) => x * 255) : n.slice(0, 3);
}
export const isGreen = ([r, g]: number[]) => g! > r! + 20;
export const isRed = ([r, g]: number[]) => r! > g! + 20;
export const isPurple = ([r, g, b]: number[]) => b! > g! + 20 && r! > g!;
