// RK-32 on a phone: as before: Full 4th quarters in one column, Closers without the games list, no sideways scroll.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { noSidewaysScroll } from './helpers.ts';

test('phone: Full 4th quarters one column, Closers as before, no sideways scroll', async ({ page }, info) => {
  await page.goto('/fullq4?s=2025-26');
  await expect(page.getByTestId('fq-cols')).toHaveAttribute('data-cols', '1');
  await expect(page.getByTestId('fq-table')).toHaveCount(1);
  await noSidewaysScroll(page, 'fullq4');
  await page.goto('/team/ATL?s=2026-27');
  await expect(page.getByTestId('closers-table')).toBeVisible();
  await expect(page.getByTestId('closers-games')).toHaveCount(0);
  await noSidewaysScroll(page, 'averages');
  mkdirSync('screenshots', { recursive: true });
  await page.getByTestId('closers').screenshot({ path: `screenshots/${info.project.name}-rk32-closers.png` });
});
