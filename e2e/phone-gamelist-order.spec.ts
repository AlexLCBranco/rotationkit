// RK-18 (phone, 390 px): the folded games list opens with ATL's latest game on top and the opener at the bottom.

import { test, expect } from '@playwright/test';
import { index, noSidewaysScroll } from './helpers.ts';

const S = '2026-27';
const atl = index(S).filter((e) => e.home === 'ATL' || e.away === 'ATL').sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

test('phone: ATL games list, newest first, no sideways scroll', async ({ page }) => {
  await page.goto(`/game/latest?t=ATL&s=${S}`);
  await page.getByTestId('list-expand').tap();
  const rows = page.getByTestId('list-row');
  await expect(rows).toHaveCount(atl.length);
  await expect(rows.first()).toHaveAttribute('data-id', atl.at(-1)!.id);
  await expect(rows.last()).toHaveAttribute('data-id', atl[0]!.id);
  await noSidewaysScroll(page, 'games list');
});
