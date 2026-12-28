// RK-60: the same steps on a computer and on a phone.

import { expect, type Page } from '@playwright/test';
import { noSidewaysScroll, settle } from './helpers.ts';
import { PAGE } from './mine.ts';

export async function rename(page: Page) {
  await page.goto(`${PAGE}&fc=q4-rest`);
  await settle(page);
  const chip = page.getByTestId('pattern-chip');
  const line = page.locator('[data-testid=pattern-line][data-kind=rest]').first();
  await expect(chip).toHaveText('Q4: Mitchell minutes ×');
  await expect(line).toHaveText(/^Mitchell minutes · \d+:\d0 to \d+:\d0 · \d+ games?$/);
  await expect(line).toHaveAttribute('title', /^Starts, rests \d+:\d0 to \d+:\d0, finishes\n/);
  await page.getByTestId('readout-settings').click();
  const box = page.getByTestId('my-name-rest');
  await expect(box).toHaveValue('Mitchell minutes');
  await expect(page.getByTestId('my-names').locator('input')).toHaveCount(6);
  await box.fill('Don time');
  await expect(chip).toHaveText('Q4: Don time ×');
  await expect(line).toHaveText(/^Don time · /);
  await noSidewaysScroll(page, 'settings open');
  await page.getByTestId('my-names').scrollIntoViewIfNeeded();
}
