// RK-58: the same steps on a computer and on a phone.

import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { nothingMissing } from './notLoadedData.ts';
import { CURRENT, expectNoCutText, noSidewaysScroll, settle, trackErrors } from './helpers.ts';
import type { LastGame } from '../src/domain/lastGames.ts';

export const HIM = 1630558; // Davion Mitchell
export const PAGE = `/player/MIA/${HIM}?s=${CURRENT}`;
export const lastGames = async (page: Page) => (await (await page.request.get(`/data/${CURRENT}/last.json`)).json()) as LastGame[];

/** Stars put in the browser before the page opens. */
export const withStars = (page: Page, ids: number[]) => page.addInitScript((v) => localStorage.getItem('rk.watch') ?? localStorage.setItem('rk.watch', v), JSON.stringify(ids));

export async function starRoundTrip(page: Page, shot: string) {
  const errors = trackErrors(page);
  await nothingMissing(page);
  await page.goto('/');
  await settle(page);
  await expect(page.getByTestId('my-players-none')).toBeVisible();
  await page.goto(PAGE);
  await settle(page);
  const star = page.getByTestId('player-title').getByTestId('star');
  await expect(star).toHaveAttribute('data-on', '0');
  await star.click();
  await expect(star).toHaveAttribute('data-on', '1');
  expect(page.url()).not.toMatch(/star|watch|mine/);

  // Home: his line
  const him = (await lastGames(page)).find((x) => x.id === HIM)!;
  await page.goto('/');
  await settle(page);
  const line = page.locator(`[data-testid=my-player][data-player="${HIM}"]`);
  await expect(line.getByTestId('my-player-game')).toContainText(`${him.home ? 'vs' : '@'} ${him.opp}`);
  await expect(line.getByTestId(him.out ? 'my-player-out' : 'my-player-min')).toBeVisible();
  await noSidewaysScroll(page, 'Home');
  await expectNoCutText(page, 'Home');
  await page.screenshot({ path: `screenshots/${shot}-home.png` });

  // Leaders: only him, and the switch stays on in the other views
  await page.goto('/leaders?w=season');
  await settle(page);
  await page.getByTestId('mine-switch').check();
  await expect(page).toHaveURL(/mine=1/);
  await expect(page.locator('[data-testid=leaders-row], [data-testid=mine-empty]').first()).toBeVisible();
  for (const r of await page.getByTestId('leaders-row').all()) expect(await r.getAttribute('data-player')).toBe(String(HIM));
  await noSidewaysScroll(page, 'Leaders');

  // the file: export, clear, import
  await page.goto('/');
  await settle(page);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('list-export').click()]);
  expect(file.suggestedFilename()).toMatch(/^hoop-rotations-my-list-\d{4}-\d\d-\d\d\.json$/);
  const path = await file.path();
  expect(JSON.parse(readFileSync(path, 'utf8')).stars).toEqual([HIM]);
  await expect(page.getByTestId('list-said')).toHaveText('Saved: 1 starred player.');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await settle(page);
  await expect(page.getByTestId('my-players-none')).toBeVisible();
  await page.getByTestId('list-file').setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.getByTestId('list-said')).toContainText('Nothing changed');
  await page.getByTestId('list-file').setInputFiles(path);
  await expect(page.getByTestId('list-said')).toHaveText('Put back: 1 starred player.');
  await expect(line).toBeVisible();
  expect(errors).toEqual([]);
}
