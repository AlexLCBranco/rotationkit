// RK-61 (private build): notes on a player, on a computer.

import { test, expect } from '@playwright/test';
import { PAGE } from './mine.ts';
import { dots, noteRoundTrip } from './notes.ts';
import { settle } from './helpers.ts';

test('add, change, a click outside saves, delete and Ctrl+Z; the dot by his name', async ({ page }) => {
  const { errors, notes, add } = await noteRoundTrip(page, 'rk61');
  await page.keyboard.press('Control+z');
  await expect(notes).toHaveCount(2);
  await expect(notes.nth(1)).toContainText('changed');
  // the × only while the mouse is on the note
  await page.mouse.move(800, 500);
  await expect(notes.first().getByTestId('note-delete')).toHaveCSS('opacity', '0');
  await dots(page);
  // never lost: going to another page, or closing this one, while typing
  await page.goto(PAGE);
  await settle(page);
  await add('typed, then a link');
  await page.getByTestId('tab-leaders').click();
  await page.goBack();
  await expect(notes.first()).toContainText('typed, then a link');
  await add('typed, then a reload');
  await page.reload();
  await expect(notes.first()).toContainText('typed, then a reload');
  await expect(notes).toHaveCount(4);
  expect(errors).toEqual([]);
});
