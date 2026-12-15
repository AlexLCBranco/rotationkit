// RK-31 on a computer: "When he sits" is four small boxes Q1–Q4 under "First change (usual clock)": "sits 2:50" /
// "in 8:10", no codes; hover gives the full sentence; the "Minutes & fouls" table no longer scrolls sideways at 1280.

import { test, expect } from '@playwright/test';

test('Averages ATL season: four quarter boxes, plain words, no sideways scroll at 1280 px', async ({ page }) => {
  await page.goto('/team/ATL?s=2026-27');
  const table = page.getByTestId('averages-table');
  await expect(table).toBeVisible();
  await expect(table.locator('thead')).toContainText('First change (usual clock)');
  const cells = table.getByTestId('sit-cell');
  const rows = await table.getByTestId('avg-row').count();
  await expect(cells).toHaveCount(rows * 4);
  const texts = await cells.allInnerTexts();
  for (const t of texts) {
    expect(t).not.toContain('~');
    expect(t).not.toMatch(/\(\d+\)/);
    expect(t.trim()).toMatch(/^(—|((sits|in) \d+:\d\d\s*)+)$/);
  }
  expect(texts.some((t) => t.startsWith('sits '))).toBe(true);
  // The table's box does not scroll sideways.
  const wrap = table.locator('xpath=..');
  const [sw, cw] = await wrap.evaluate((el) => [el.scrollWidth, el.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw + 1);
  // Hover a box: the full sentence with the count.
  const full = cells.filter({ hasText: /^sits / }).first();
  const title = await full.getAttribute('title');
  expect(title).toMatch(/^In \d+ of \d+ games he first sat down with about \d+:\d\d left in the (1st|2nd|3rd|4th) quarter\./);
  await full.hover();
  // Player page: the same boxes instead of the sentence.
  await page.goto('/player/ATL/1630552?s=2026-27');
  const boxes = page.getByTestId('sit-box');
  await expect(boxes).toHaveCount(4);
  await expect(page.getByTestId('sit-line')).not.toContainText('~');
});
