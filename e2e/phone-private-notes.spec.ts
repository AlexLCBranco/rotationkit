// RK-61 (private build): notes on a player, on a phone.

import { test, expect } from '@playwright/test';
import { dots, noteRoundTrip } from './notes.ts';

test('add, change, a tap outside saves, delete and "Undo"; the dot by his name', async ({ page }) => {
  const { errors, notes } = await noteRoundTrip(page, 'rk61-phone');
  await page.getByTestId('note-undo').tap();
  await expect(notes).toHaveCount(2);
  await expect(page.getByTestId('note-gone')).toHaveCount(0);
  await dots(page);
  expect(errors).toEqual([]);
});
