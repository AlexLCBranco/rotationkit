// RK-33 on a phone: pick two players under Without… inside the folded filters; the folded line names both, whole.

import { expect, test } from '@playwright/test';
import { expectNoCutText, noSidewaysScroll, settle, trackErrors } from './helpers.ts';

test('phone: pick two players under Without…, the count changes, the folded line names both, reload keeps both', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/team/ORL?s=2025-26');
  await settle(page);
  const label = page.getByTestId('selection-label').first();
  await page.getByTestId('filter-line').tap();
  await page.getByTestId('ww-mode').getByRole('tab', { name: 'Without…' }).tap();
  const chip = (name: string) => page.getByTestId('ww-player').getByRole('checkbox', { name, exact: true });
  await chip('F. Wagner').tap();
  await chip('Black').tap(); // the fold stays open while players are picked
  await expect(label).toHaveText('All 2025-26 games without F. Wagner and Black · based on 15 games · regular season');
  await page.getByTestId('filter-line').tap(); // "Done"
  await expect(page.getByTestId('filter-chips')).toHaveCount(0);
  await expect(page.getByTestId('filter-words')).toHaveText('Season · Without F. Wagner, Black · Any rest');
  await page.reload();
  await settle(page);
  await expect(page.getByTestId('filter-words')).toHaveText('Season · Without F. Wagner, Black · Any rest');
  await expect(label).toContainText('based on 15 games');
  await expect(page.getByTestId('ww-groups')).toContainText('Without F. Wagner, Black · 15 games');
  await noSidewaysScroll(page, 'averages');
  await expectNoCutText(page, 'averages');
  await page.screenshot({ path: 'screenshots/phone-withwithout.png' });
  expect(errors).toEqual([]);
});
