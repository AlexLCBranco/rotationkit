// RK-38 on a phone: short stints' times outside the bars never make the page scroll sideways.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { noSidewaysScroll } from './helpers.ts';

test('Castle player page: no sideways scroll; screenshot', async ({ page }) => {
  mkdirSync('screenshots', { recursive: true });
  await page.goto('/player/SAS/1642264?s=2026-27');
  await expect(page.getByTestId('pl-stint-out').first()).toBeVisible();
  await noSidewaysScroll(page, 'player page');
  await page.screenshot({ path: 'screenshots/phone-rk38-short-stints.png', fullPage: true });
});
