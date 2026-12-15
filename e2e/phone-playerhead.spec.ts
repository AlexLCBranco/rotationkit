// RK-30 on a phone: the player comes first (above the roster fold and the filters), and a stint label is drawn only
// inside its own bar: no label lies outside its bar, no two labels touch.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { noSidewaysScroll } from './helpers.ts';

test('phone: player page starts with the player, labels stay inside their bars', async ({ page }, info) => {
  await page.goto('/player/ATL/1630552?s=2026-27');
  await expect(page.getByTestId('player-grid')).toBeVisible();
  await page.waitForLoadState('networkidle');
  const first = page.locator('.page h1').first();
  await expect(first).toHaveAttribute('data-testid', 'player-title');
  await expect(first).toContainText('Jalen Johnson');
  const [h, filters] = await Promise.all([page.getByTestId('player-head').boundingBox(), page.getByTestId('filter-fold').boundingBox()]);
  expect(h!.y + h!.height).toBeLessThanOrEqual(filters!.y + 1);
  expect(h!.y).toBeLessThan(844);

  const boxes = await page.getByTestId('pl-stint-label').evaluateAll((els) =>
    els.map((l) => {
      const bar = l.closest('[data-testid=pl-stint]')!.getBoundingClientRect();
      const r = document.createRange();
      r.selectNodeContents(l);
      const t = r.getBoundingClientRect();
      const b = l.getBoundingClientRect();
      return { text: l.textContent, bar: { l: bar.left, r: bar.right }, box: { l: Math.min(t.left, b.left), t: Math.min(t.top, b.top), r: Math.max(t.right, b.right), b: Math.max(t.bottom, b.bottom) } };
    }),
  );
  expect(boxes.length).toBeGreaterThan(0);
  for (const { text, bar, box } of boxes) {
    expect(box.l, `${text} left`).toBeGreaterThanOrEqual(bar.l - 0.5);
    expect(box.r, `${text} right`).toBeLessThanOrEqual(bar.r + 0.5);
  }
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const [a, b] = [boxes[i]!.box, boxes[j]!.box];
      const overlap = a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
      expect(overlap, `${boxes[i]!.text} / ${boxes[j]!.text}`).toBe(false);
    }
  await noSidewaysScroll(page, 'player');
  mkdirSync('screenshots', { recursive: true });
  await page.screenshot({ path: `screenshots/${info.project.name}-rk30-player-head.png` });
});
