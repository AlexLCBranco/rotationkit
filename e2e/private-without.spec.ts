// RK-59 (private build): one click on "See him without them" sets the filter; Reset takes it off.

import { test, expect } from '@playwright/test';
import { settle } from './helpers.ts';
import { clickIt } from './without.ts';

test('the click sets the filter and the address, the bar says it, Reset clears it', async ({ page }) => {
  const { picked } = await clickIt(page);
  await expect(page.locator('[data-testid=ww-mode] [data-value=without]')).toHaveText(new RegExp(`^Without .+ \\+${picked.length - 1}$`));
  await page.screenshot({ path: 'screenshots/rk59.png' });
  await page.getByTestId('bar-reset').click();
  await expect(page).not.toHaveURL(/m=without/);
  await expect(page.getByTestId('without-them')).toHaveAttribute('aria-pressed', 'false');
});

test('fewer than 3 games: the page says how many, also in the oldest season', async ({ page }) => {
  // the team's five with the most minutes: no game without all of them, or a handful
  await page.goto('/player/ORL/1631094?s=2025-26');
  await settle(page);
  const ids = await page.getByTestId('roster-player').evaluateAll((els) => els.map((e) => e.getAttribute('data-player')).filter((x) => x !== '1631094').slice(0, 6));
  await page.goto(`/player/ORL/1631094?s=2025-26&p=${ids.join(',')}&m=without`);
  await settle(page);
  const n = Number(/based on (\d+) game/.exec(await page.getByTestId('selection-label').innerText())![1]);
  expect(n).toBeLessThan(3);
  await expect(page.getByTestId('low-sample')).toContainText(n ? `Only ${n} game` : 'No games');
});
