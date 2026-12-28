// RK-60 (private build): his own names for the patterns.

import { test, expect } from '@playwright/test';
import { settle } from './helpers.ts';
import { rename } from './patternNames.ts';

test('a name typed in Settings is in the box, the chip and the title of Leaders\' third view; an empty one = the plain words', async ({ page }) => {
  await rename(page);
  await page.screenshot({ path: 'screenshots/rk60.png' });
  await page.goto('/q4rest');
  await settle(page);
  await expect(page.getByTestId('how-q4rest')).toHaveText('4th quarter: Don time');
  await expect(page).toHaveTitle(/^4th quarter: Don time · /);
  await expect(page.getByTestId('rr-rule')).toHaveAttribute('title', /sits down, comes back in the same quarter/);
  await page.goBack();
  await settle(page);
  await page.getByTestId('readout-settings').click();
  await page.getByTestId('my-name-rest').fill('');
  await expect(page.getByTestId('pattern-chip')).toHaveText('Q4: starts, rests, finishes ×');
  await page.reload();
  await expect(page.getByTestId('pattern-chip')).toHaveText('Q4: starts, rests, finishes ×');
  await page.goto('/q4rest');
  await expect(page.getByTestId('how-q4rest')).toHaveText('4th quarter: rest and return');
});
