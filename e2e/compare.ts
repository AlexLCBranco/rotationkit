// RK-69: shared by the desktop and the phone test of Compare.

import { expect, type Locator, type Page } from '@playwright/test';
import { CURRENT, noSidewaysScroll, settle } from './helpers.ts';

export const HIM = `/player/MIA/1630558?s=${CURRENT}`; // Davion Mitchell
export const OTHER = 1628389; // Bam Adebayo
export const half = (page: Page, n: 1 | 2) => page.locator(`[data-testid=compare-half][data-half="${n}"]`);

/** Two halves with bars, their tracks at exactly the same place and width, so the quarters line up. */
export async function oneScale(page: Page) {
  const box = async (h: Locator) => {
    await expect(h.getByTestId('pl-stint').first()).toBeVisible();
    return h.locator('.track').evaluateAll((els) => els.map((e) => [e.getBoundingClientRect().left, e.getBoundingClientRect().width, ...[...e.querySelectorAll('.block')].slice(0, 4).map((b) => b.getBoundingClientRect().left)].map((x) => Math.round(x * 10) / 10).join()));
  };
  const tracks = [...(await box(half(page, 1))), ...(await box(half(page, 2)))];
  expect(new Set(tracks).size, tracks.join(' | ')).toBe(1);
  const axis = await page.locator('[data-testid=compare] .axis-labels').evaluateAll((els) => els.map((e) => [...e.children].map((s) => `${s.textContent}@${Math.round(s.getBoundingClientRect().left)}`).join()));
  expect(axis).toHaveLength(2);
  expect(axis[0]).toBe(axis[1]);
  await noSidewaysScroll(page, 'compare');
}

/** The address opens the same comparison again. */
export async function reopens(page: Page) {
  const words = await page.getByTestId('compare-diff').innerText();
  const url = page.url();
  await page.goto('about:blank');
  await page.goto(url);
  await settle(page);
  await expect(page.getByTestId('compare-diff')).toHaveText(words.replace(/\s+/g, ' '), { useInnerText: true });
  await oneScale(page);
  expect(page.url()).toBe(url);
}

export async function threeWays(page: Page, shot: string) {
  await page.goto(HIM);
  await settle(page);
  await expect(page.getByTestId('game-row').first()).toBeVisible();
  await page.getByTestId('compare-open').click();
  await expect(page).toHaveURL(/[?&]cmp=player/);

  // another player: found by name
  await page.getByTestId('compare-search').fill('adebayo');
  await page.locator(`[data-testid=compare-result][data-player="${OTHER}"]`).click();
  await expect(page).toHaveURL(new RegExp(`[?&]cmp=MIA-${OTHER}(&|$)`));
  await oneScale(page);
  await expect(half(page, 1).locator('.cmp-head')).toContainText('Davion Mitchell');
  await expect(half(page, 2).locator('.cmp-head')).toContainText('Bam Adebayo');
  await expect(page.getByTestId('compare-diff')).toContainText(/Minutes a game: Mitchell \d+:\d\d, Adebayo \d+:\d\d/);
  await page.screenshot({ path: `screenshots/${shot}-player.png`, fullPage: true });
  await reopens(page);

  // the same player, another stretch
  await page.getByRole('button', { name: 'Same player, another stretch' }).click();
  await expect(page).toHaveURL(/[?&]cmp=self&cw=5/);
  await oneScale(page);
  await expect(half(page, 1).getByTestId('selection-label')).toContainText(`All ${CURRENT} games`);
  await expect(half(page, 2).getByTestId('selection-label')).toContainText('Last 5 games');
  await expect(page.getByTestId('compare-diff')).toContainText(/\d+:\d\d on top, \d+:\d\d below/);
  await page.screenshot({ path: `screenshots/${shot}-self.png`, fullPage: true });
  await reopens(page);

  // one game against his usual
  await page.getByRole('button', { name: 'One game against his usual' }).click();
  await expect(page).toHaveURL(/[?&]cmp=\d{10}/);
  await page.getByTestId('compare-game').click();
  const game = page.getByTestId('compare-games').locator('button').nth(3);
  const id = (await game.getAttribute('data-game'))!;
  await game.click();
  await expect(page).toHaveURL(new RegExp(`cmp=${id}`));
  await oneScale(page);
  await expect(half(page, 1).getByTestId('compare-row')).toHaveCount(1);
  await expect(half(page, 1).getByTestId('compare-row')).toHaveAttribute('data-game', id);
  await expect(half(page, 2).getByTestId('compare-row')).toHaveCount(0);
  await expect(half(page, 2).getByTestId('compare-usual')).toBeVisible();
  await expect(page.getByTestId('compare-diff')).toContainText(/Minutes: usually \d+:\d\d, that night \d+:\d\d/);
  await page.screenshot({ path: `screenshots/${shot}-game.png`, fullPage: true });
  await reopens(page);
}
