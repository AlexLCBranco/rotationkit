// RK-68: ORL–CLE of Dec 16, 2026 an hour and a half after its start. The site has no live game (the NBA lets neither
// Vercel's servers nor a browser on this site read its feed): the game waits for the data job like any other.

import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { ScheduleEntry } from '../src/domain/types.ts';
import { CURRENT, noSidewaysScroll, settle, trackErrors } from './helpers.ts';
import { CLE, oneGameBehind, player } from './notLoadedData.ts';

const TIP = Date.parse((JSON.parse(readFileSync('tests/fixtures/schedule-2026-27-ORL.json', 'utf8')) as ScheduleEntry[]).find((e) => e.id === CLE)!.tip!);

export async function noLiveGame(page: Page, shot: string) {
  const errors = trackErrors(page);
  const asked: string[] = [];
  page.on('request', (r) => /\/api\/|liveData/.test(r.url()) && asked.push(r.url()));
  await oneGameBehind(page);
  await page.clock.setFixedTime(new Date(TIP + 90 * 60_000));
  for (const [at, wait] of [
    [`/?game=${CLE}`, 'text=Rotation data not available'],
    [`/player/ORL/${player.id}?s=${CURRENT}`, '[data-testid=game-row]'],
    [`/?date=2026-12-16&s=${CURRENT}`, `[data-testid=dv-game][data-game="${CLE}"]`],
  ] as const) {
    await page.goto(at);
    await expect(page.locator(wait).first(), at).toBeVisible();
    await settle(page);
    await expect(page.locator('body'), at).not.toContainText(/LIVE|live data/);
    await noSidewaysScroll(page, at);
  }
  await page.screenshot({ path: `screenshots/${shot}.png` });
  expect(asked).toEqual([]);
  expect(errors).toEqual([]);
}
