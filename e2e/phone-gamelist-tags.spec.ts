// RK-25 on a phone: each game is one or two lines (date, opponent, score; then its tags), never three; no sideways scroll.

import { test, expect } from '@playwright/test';

test('phone: ATL 2026-27 games list rows are one or two lines, tags line up, no sideways scroll', async ({ page }) => {
  await page.goto('/game/latest?t=ATL&s=2026-27');
  await page.getByTestId('list-expand').tap();
  await expect(page.getByTestId('list-row').first()).toBeVisible();
  const rows = await page.locator('[data-testid=list-row], [data-testid=upcoming-row]').evaluateAll((trs) =>
    trs.map((tr) => {
      // Lines = groups of cells whose vertical centres are within 8 px of each other.
      const mids = [...tr.querySelectorAll('td')]
        .filter((td) => td.getBoundingClientRect().width > 0 && getComputedStyle(td).display !== 'none')
        .map((td) => (td.getBoundingClientRect().top + td.getBoundingClientRect().bottom) / 2)
        .sort((a, b) => a - b);
      return mids.filter((m, i) => i === 0 || m - mids[i - 1]! > 8).length;
    }),
  );
  expect(rows.length).toBeGreaterThan(10);
  for (const n of rows) {
    expect(n).toBeGreaterThanOrEqual(1);
    expect(n).toBeLessThanOrEqual(2);
  }
  // Line one: date, opponent and score on the same line.
  const first = page.getByTestId('list-row').first();
  const [d, s] = await Promise.all([first.locator('.gl-date').boundingBox(), first.getByTestId('list-result').boundingBox()]);
  expect(Math.abs(d!.y - s!.y)).toBeLessThan(4);
  // Each kind of tag starts at the same left edge on every row.
  const lefts = await page.locator('[data-testid=list-row] [data-testid=tag-3in4]').evaluateAll((els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().left)))]);
  expect(lefts).toHaveLength(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: 'screenshots/phone-gamelist-tags.png', fullPage: false });
});
