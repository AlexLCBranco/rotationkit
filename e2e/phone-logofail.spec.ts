// 2026-12-15: when cdn.nba.com logos fail (GitHub's runners, some networks), Home on a phone stays 390 px wide: the
// fallback colour square takes exactly the logo's box.

import { test, expect } from '@playwright/test';
import { noSidewaysScroll, settle } from './helpers.ts';

test('phone: Home with failing logos does not scroll sideways', async ({ page }) => {
  await page.route('https://cdn.nba.com/logos/**', async (r) => {
    await new Promise((res) => setTimeout(res, 300));
    await r.abort();
  });
  await page.addInitScript(() => localStorage.setItem('rk.team', 'ORL'));
  await page.goto('/');
  await settle(page);
  await expect(page.locator('.logo-fallback, .team-cell-fallback').first()).toBeVisible();
  await page.waitForTimeout(300);
  await noSidewaysScroll(page, 'home, logos failed');
});
