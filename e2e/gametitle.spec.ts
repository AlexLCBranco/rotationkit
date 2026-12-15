// RK-27 on a computer: the title is one line, the "·" stays between the score and the date; logos are square.

import { test, expect } from '@playwright/test';

test('desktop: ATL @ POR title keeps "· Dec 12, 2026" on the score line; both logos the same square', async ({ page }) => {
  await page.goto('/game/0022600348?t=ATL&s=2026-27');
  const date = page.getByTestId('game-title-date');
  await expect(date).toBeVisible();
  expect((await date.innerText()).trim()).toMatch(/^· Dec 12, 2026/);
  const sizes = await page.locator('.game-title .team-cell-logo').evaluateAll((els) => els.map((e) => [Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)]));
  expect(sizes).toEqual([
    [30, 30],
    [30, 30],
  ]);
});
