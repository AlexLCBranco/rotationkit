// RK-31 on a phone: the quarter boxes on Averages and the player page; a tap gives the full sentence; no page-level
// sideways scroll.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { noSidewaysScroll } from './helpers.ts';

test('phone: first change boxes, tap for the sentence, no sideways scroll', async ({ page }, info) => {
  await page.goto('/team/ATL?s=2026-27');
  await expect(page.getByTestId('averages-table')).toBeVisible();
  await noSidewaysScroll(page, 'averages');
  await page.goto('/player/ATL/1630552?s=2026-27');
  const boxes = page.getByTestId('sit-box');
  await expect(boxes).toHaveCount(4);
  const box = boxes.filter({ hasText: /sits|in / }).first();
  await box.scrollIntoViewIfNeeded();
  await box.tap();
  await expect(page.getByTestId('tap-tip')).toContainText(/^In \d+ of \d+ games he first (sat down|came in) with about \d+:\d\d left/);
  await noSidewaysScroll(page, 'player');
  mkdirSync('screenshots', { recursive: true });
  await page.getByTestId('sit-line').screenshot({ path: `screenshots/${info.project.name}-rk31-sit-boxes.png` });
});
