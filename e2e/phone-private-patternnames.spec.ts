// RK-60 (private build): his own names for the patterns, on a phone.

import { test } from '@playwright/test';
import { rename } from './patternNames.ts';

test('a name typed in Settings is in the box and the chip', async ({ page }) => {
  await rename(page);
  await page.screenshot({ path: 'screenshots/rk60-phone.png' });
});
