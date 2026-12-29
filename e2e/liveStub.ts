// RK-68: ORL–CLE of Dec 16, 2026 as if it were being played: our data does not have it (notLoadedData.ts), the clock
// stands an hour and a half after its start, and /api/live is a stand-in that cuts the finished game at `now`.

import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Game, PlayerGame, ScheduleEntry } from '../src/domain/types.ts';
import { CURRENT } from './helpers.ts';
import { CLE, oneGameBehind } from './notLoadedData.ts';

export const finished = JSON.parse(readFileSync(`data/${CURRENT}/games/${CLE}.json`, 'utf8')) as Game;
export const TIP = Date.parse((JSON.parse(readFileSync('tests/fixtures/schedule-2026-27-ORL.json', 'utf8')) as ScheduleEntry[]).find((e) => e.id === CLE)!.tip!);
export const Q3_412 = 1908; // Q3 4:12

export function soFar(t: number): Game {
  const [, home, away] = finished.score.filter((s) => s[0] <= t).at(-1)!;
  return {
    ...finished,
    soFar: t,
    periods: 4,
    home: { ...finished.home, score: home },
    away: { ...finished.away, score: away },
    margin: finished.margin.filter((m) => m[0] <= t),
    score: finished.score.filter((m) => m[0] <= t),
    players: finished.players.map((p) => {
      const stints = p.stints.filter(([s]) => s < t).map((s): PlayerGame['stints'][number] => [s[0], Math.min(s[1], t), s[2], ...(s[3] ? [s[3].filter((f) => f <= t)] : [])] as PlayerGame['stints'][number]);
      const { quality: _, ...q } = p as PlayerGame & { quality?: unknown };
      void _;
      return { ...q, stints, min: stints.reduce((x, [a, b]) => x + b - a, 0), played: stints.length > 0, fouls: (p.fouls ?? []).filter((f) => f[0] <= t), pf: (p.fouls ?? []).filter((f) => f[0] <= t).length };
    }),
  };
}

/** An ORL player on the court just before and after Q3 4:12 (his bar grows). */
export const onIt = finished.players.find((p) => p.team === 'ORL' && p.stints.some(([s, e]) => s < Q3_412 - 60 && e >= Q3_412 + 90))!;

export interface Stub {
  /** The game's clock (seconds played); 'final' = over; 'soon' = no play yet; 'down' = no answer. */
  now: number | 'final' | 'soon' | 'down';
  asked: number;
}

export async function livePage(page: Page, now: Stub['now'] = Q3_412): Promise<Stub> {
  const stub: Stub = { now, asked: 0 };
  await oneGameBehind(page, false);
  await page.clock.install({ time: TIP + 90 * 60_000 });
  await page.route('**/api/live?*', async (r) => {
    stub.asked++;
    if (new URL(r.request().url()).searchParams.get('game') !== CLE) return r.fulfill({ status: 400, json: { error: 'wrong game' } });
    if (stub.now === 'down') return r.fulfill({ status: 502, json: { error: 'the NBA does not answer' } });
    if (stub.now === 'soon') return r.fulfill({ json: { state: 'soon' } });
    return r.fulfill({ json: stub.now === 'final' ? { state: 'final', game: finished } : { state: 'live', game: soFar(stub.now) } });
  });
  return stub;
}

/** The tab goes out of view, or comes back. */
export const setInView = (page: Page, on: boolean) =>
  page.evaluate((v) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'visible' : 'hidden') });
    document.dispatchEvent(new Event('visibilitychange'));
  }, on);
