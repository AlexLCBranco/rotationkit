// RK-47: the site as it was at 5:00 UTC on Dec 17, 2026, had the data update missed ORL–CLE (Dec 16, over by then):
// the data ends on Dec 15 and the schedule is the copy saved before that game (tests/fixtures).

import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Game, GameIndexEntry } from '../src/domain/types.ts';
import { CURRENT } from './helpers.ts';

export const CLE = '0022600372';
export const LINE = 'Game played, data not available yet';
export const NOTE = '1 played game not in these numbers yet';
const LAST_DAY = '2026-12-15';

const read = (f: string) => JSON.parse(readFileSync(f, 'utf8'));
const index = (read(`data/${CURRENT}/index.json`) as GameIndexEntry[]).filter((e) => e.date <= LAST_DAY);
const ids = new Set(index.map((e) => e.id));
export const lastGame = index.filter((e) => e.home === 'ORL' || e.away === 'ORL').at(-1)!;
const orl = read(`data/${CURRENT}/games/${lastGame.id}.json`) as Game;
export const player = orl.players.find((p) => p.team === 'ORL' && p.played && p.stints.length)!;

/** The clock stands at noon (UTC) after the last day in the data: a game played today with no data yet (RK-47) is not there. */
export async function nothingMissing(page: Page) {
  const last = (read(`data/${CURRENT}/index.json`) as GameIndexEntry[]).map((e) => e.date.slice(0, 10)).sort().at(-1)!;
  await page.clock.setFixedTime(new Date(Date.parse(`${last}T12:00:00Z`) + 86_400_000));
}

/** `clock` false: the test sets its own (RK-68: ORL–CLE is being played). */
export async function oneGameBehind(page: Page, clock = true) {
  if (clock) await page.clock.setFixedTime(new Date('2026-12-17T05:00:00Z'));
  const json = (path: string, body: unknown) => page.route(`**/data/${CURRENT}/${path}`, (r) => r.fulfill({ json: body }));
  await json('index.json', index);
  await json('schedule.json', read('tests/fixtures/schedule-2026-27-ORL.json'));
  const q = read(`data/${CURRENT}/quarters.json`);
  await json('quarters.json', { ...q, games: q.games.filter((g: [string]) => ids.has(g[0])) });
  const apps = read(`data/${CURRENT}/appearances.json`) as Record<string, [string, string][]>;
  await json('appearances.json', Object.fromEntries(Object.entries(apps).map(([p, l]) => [p, l.filter(([g]) => ids.has(g))])));
  await page.route(`**/data/${CURRENT}/teams/*.json`, async (r) => {
    const games = (await (await r.fetch()).json()) as Game[];
    await r.fulfill({ json: games.filter((g) => ids.has(g.id)) });
  });
}
