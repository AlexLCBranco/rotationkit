// RK-59 (private build): "See him without them" on a phone.

import { test } from '@playwright/test';
import { clickIt } from './without.ts';

test('a tap sets the filter and the address', async ({ page }) => {
  await clickIt(page, true);
  await page.screenshot({ path: 'screenshots/rk59-phone.png' });
});
