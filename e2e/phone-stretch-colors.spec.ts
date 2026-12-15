// RK-19 (phone, 390 px): tapping a busy-stretch tag shows played games green (won) or red (lost); no sideways scroll.

import { test, expect } from '@playwright/test';
import { noSidewaysScroll } from './helpers.ts';
import { findStretch, isGreen, isRed, rgb } from './stretchData.ts';

test('phone: stretch pop-up with a win and a loss shows green and red squares', async ({ page }) => {
  const f = findStretch('2025-26', (r) => r.includes('win') && r.includes('loss'))!;
  expect(f).not.toBeNull();
  await page.goto(`/game/${f.from}?t=${f.team}&s=2025-26`);
  await page.locator(`[data-testid=header-tags][data-team=${f.team}] [data-testid=tag-3in4]`).tap();
  const pop = page.getByTestId('tif-pop');
  await expect(pop).toBeVisible();
  await expect(pop.locator('[data-result]')).toHaveCount(f.result.size);
  for (const [id, res] of f.result) {
    const sq = pop.locator(`[data-testid=tip-game][data-id="${id}"]`);
    await expect(sq).toHaveAttribute('data-result', res);
    const c = rgb(await sq.evaluate((e) => getComputedStyle(e).backgroundColor));
    expect(res === 'win' ? isGreen(c) : isRed(c), `${id} ${res}: ${c}`).toBe(true);
  }
  await noSidewaysScroll(page, 'stretch pop-up');
});
