// RK-38: on the player page a short stint shows its time beside (or above) its bar. Stephon
// Castle, Oct 23 vs HOU, a 1:09 stint in the 3rd quarter.

import { test, expect } from '@playwright/test';
import { index } from './helpers.ts';

const S = '2026-27';
const GAME = index(S).find((e) => e.date === '2026-10-23' && e.away === 'HOU' && e.home === 'SAS')!.id;
const CASTLE = 1642264;

test('Castle, Oct 23 vs HOU: the 1:09 stint shows "1:09" next to its bar; no label overlaps another or a bar', async ({ page }) => {
  await page.goto(`/player/SAS/${CASTLE}?s=${S}`);
  const row = page.getByTestId('game-row').filter({ has: page.locator(`a[href*="${GAME}"]`) });
  await expect(row).toHaveCount(1);
  await expect(row.getByTestId('pl-stint-out').filter({ hasText: /^1:09$/ })).toBeVisible();
  const bad = await page.locator('.track').evaluateAll((tracks) =>
    tracks.flatMap((t) => {
      const outs = [...t.querySelectorAll('[data-testid=pl-stint-out]')].map((e) => e.getBoundingClientRect());
      const bars = [...t.querySelectorAll('[data-testid=pl-stint]')].map((e) => e.getBoundingClientRect());
      const hit = (a: DOMRect, b: DOMRect) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
      return outs.flatMap((o, i) => [...outs.slice(i + 1), ...bars].filter((x) => hit(o, x)).map(() => t.textContent));
    }),
  );
  expect(bad).toEqual([]);
});
