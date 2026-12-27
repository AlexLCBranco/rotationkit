// RK-53 (private build): the player page's filters are a bar that stays, each group with its name; "Show" zooms every
// row to the 2nd half or the 4th quarter; "Reset" puts every group back.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { CURRENT, noSidewaysScroll, settle, trackErrors } from './helpers.ts';

const MITCHELL = `/player/MIA/1630558?s=${CURRENT}`;
const WIGGINS = '203952';
/** His row of a known game: Dec 23, 2026 vs CHI: he left the 4th quarter with 6:32 left, 27 down, and sat the rest. */
const CHI = '0022600428';

test('the bar is one line on his screen and stays; Show › 4th quarter changes the address, the bars and the Min column; Reset', async ({ page }) => {
  const errors = trackErrors(page);
  mkdirSync('screenshots', { recursive: true });
  await page.setViewportSize({ width: 1900, height: 950 });
  await page.goto(MITCHELL);
  await settle(page);
  const bar = page.getByTestId('filter-chips');
  await expect(page.getByTestId('game-row').first()).toBeVisible();
  await expect(bar.locator('.pb-label')).toHaveText([/^Show$/, /^Games$/, /^Where$/, /^Rest$/, /^Teammates$/, /^Blowout time/]);
  expect((await bar.boundingBox())!.height).toBeLessThan(60);
  await expect(bar.locator('.seg [aria-pressed=true]')).toHaveText(['Whole game', 'Season', 'All', 'Any', 'Any', 'Hidden']);
  await expect(page.getByTestId('bar-reset')).toHaveCount(0);

  const row = page.getByTestId('game-row').filter({ has: page.locator(`a[href*="${CHI}"]`) });
  const before = await row.getByTestId('pv-min').innerText();
  await page.getByTestId('bar-show').getByRole('button', { name: '4th quarter' }).click();
  await expect(page).toHaveURL(/[?&]show=q4/);
  await expect(page.getByTestId('min-head')).toHaveText('4th quarter min');
  await expect(page.getByTestId('player-avg-top')).toContainText('4th quarter minutes');
  await expect(row.getByTestId('pv-min')).toHaveText('5:28');
  expect(before).not.toBe('5:28');
  await expect(row.getByTestId('pl-stint')).toHaveCount(1);
  await expect(row.getByTestId('pl-stint-label')).toHaveText('12:00 to 6:32');
  await expect(row.getByTestId('closing-words')).toHaveText('sat the rest · down 27');
  // stretched over the whole width: 5:28 of 12:00
  const [t, b] = [(await row.locator('.track').boundingBox())!, (await row.getByTestId('pl-stint').boundingBox())!];
  expect(b.width / t.width).toBeCloseTo(328 / 720, 2);
  await page.screenshot({ path: 'screenshots/rk53-q4.png' });

  // the bar stays in view; the words never lie over a bar
  await page.getByTestId('game-row').last().scrollIntoViewIfNeeded();
  await expect(bar).toBeInViewport({ ratio: 1 });
  const over = await page.locator('.track').evaluateAll((ts) =>
    ts.filter((x) => {
      const c = x.querySelector('.bar-closing.row')?.getBoundingClientRect();
      return c && [...x.querySelectorAll('.bar, .bar-out:not(.bar-closing):not(.above)')].some((e) => e.getBoundingClientRect().right > c.left && e.getBoundingClientRect().left < c.right);
    }).length,
  );
  expect(over).toBe(0);

  // a reload and ← keep it; another player starts on the whole game
  await page.reload();
  await settle(page);
  await expect(page.getByTestId('min-head')).toHaveText('4th quarter min');
  await expect(page.locator('[data-testid=roster-player] a').nth(1)).not.toHaveAttribute('href', /show=/);
  await page.getByTestId('bar-show').getByRole('button', { name: '2nd half' }).click();
  await expect(row.getByTestId('pv-min')).toHaveText('14:34');
  await expect(row.getByTestId('pl-stint-label')).toHaveText(['12:00 to 2:54', '12:00 to 6:32']);
  await page.goBack();
  await expect(page.getByTestId('min-head')).toHaveText('4th quarter min');

  await page.getByTestId('bar-where').getByRole('button', { name: 'Home' }).click();
  await page.getByTestId('bar-reset').click();
  await expect(page).toHaveURL(new RegExp(`${MITCHELL.replace('?', '\\?')}$`));
  await expect(page.getByTestId('bar-reset')).toHaveCount(0);
  await expect(page.getByTestId('min-head')).toHaveText('MIN');
  expect(errors).toEqual([]);
});

test('Teammates: the picked ones are on the button itself, every name in its hover', async ({ page }) => {
  await page.goto(MITCHELL);
  await settle(page);
  const mode = page.getByTestId('ww-mode');
  await mode.getByRole('button', { name: 'Without…' }).click();
  const pop = page.getByTestId('ww-pop');
  await pop.locator(`[data-value="${WIGGINS}"]`).click();
  await expect(mode.locator('[data-value=without]')).toHaveText('Without Wiggins');
  await pop.locator('[role=checkbox][aria-checked=false]').first().click();
  await expect(mode.locator('[data-value=without]')).toHaveText('Without Wiggins +1');
  await expect(mode.locator('[data-value=without]')).toHaveAttribute('title', /^Without Wiggins, \S+/);
  await expect(page.getByTestId('ww-groups')).toBeVisible();
  await noSidewaysScroll(page, 'player page');
  await page.keyboard.press('Escape');
  await expect(pop).toHaveCount(0);
  await mode.getByRole('button', { name: 'Any' }).click();
  await expect(page).not.toHaveURL(/m=without/);
});
