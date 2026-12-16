// RK-40 on the phone: the same two builds (projects phone and private-phone). The footer's "Private copy" mark only on
// the private build, and it does not make the page scroll sideways.

import { test, expect } from '@playwright/test';
import { noSidewaysScroll, settle } from './helpers.ts';

const isPrivate = () => test.info().project.name.startsWith('private');

test('phone: a game page shows "Private copy" and the calendarkit link only on the private build', async ({ page }) => {
  await page.goto('/game/0022600092?t=POR');
  await settle(page);
  await page.getByTestId('footer').scrollIntoViewIfNeeded();
  await expect(page.getByTestId('private-copy')).toHaveCount(isPrivate() ? 1 : 0);
  await expect(page.getByTestId('link-calendarkit')).toHaveCount(isPrivate() ? 1 : 0);
  if (isPrivate()) await expect(page.getByTestId('private-copy')).toBeVisible();
  await noSidewaysScroll(page, 'game page');
  await page.screenshot({ path: `screenshots/phone-sites-${isPrivate() ? 'private' : 'public'}.png`, fullPage: false });
});
