// RK-33: "With… / Without…" takes several team-mates. Real data: Orlando 2025-26, Franz Wagner and Anthony Black were
// both out in 15 games; Desmond Bane and Paolo Banchero were never both out.

import { expect, test } from '@playwright/test';
import { expectNoCutText, noSidewaysScroll, settle, trackErrors } from './helpers.ts';

test('desktop: pick two players under Without…, the count and the games change, reload keeps both', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/team/ORL?s=2025-26');
  await settle(page);
  const label = page.getByTestId('selection-label').first();
  await expect(label).toContainText('based on 82 games');
  await page.getByTestId('ww-mode').getByRole('tab', { name: 'Without…' }).click();
  await expect(page.getByTestId('ww-groups')).toContainText('Now pick one or more players');
  const chip = (name: string) => page.getByTestId('ww-player').getByRole('checkbox', { name, exact: true });
  await chip('F. Wagner').click();
  await expect(label).toContainText('without F. Wagner · based on 48 games');
  await chip('Black').click();
  await expect(chip('F. Wagner')).toHaveAttribute('aria-checked', 'true');
  await expect(chip('Black')).toHaveAttribute('aria-checked', 'true');
  await expect(label).toHaveText('All 2025-26 games without F. Wagner and Black · based on 15 games · regular season');
  await expect(page.getByTestId('ww-groups')).toContainText('Without F. Wagner, Black · 15 games');
  await expect(page).toHaveURL(/p=1630532,1641710&m=without/);
  // the games list (one square per game) changes with the pick
  await expect(page.getByTestId('player-row').first().getByTestId('game-squares').locator('[data-testid=game-square]')).toHaveCount(15);
  await page.reload();
  await settle(page);
  await expect(label).toHaveText('All 2025-26 games without F. Wagner and Black · based on 15 games · regular season');
  await expect(chip('Black')).toHaveAttribute('aria-checked', 'true');
  // a second click takes a player out again
  await chip('Black').click();
  await expect(label).toContainText('without F. Wagner · based on 48 games');
  await noSidewaysScroll(page, 'averages');
  await page.screenshot({ path: 'screenshots/desktop-withwithout.png' });
  expect(errors).toEqual([]);
});

test('desktop: no game matches → it says so, and one click shows all games', async ({ page }) => {
  await page.goto('/team/ORL?s=2025-26&p=1630217,1631094&m=without');
  await settle(page);
  await expect(page.getByTestId('ww-none').first()).toHaveText('No game where Bane and Banchero were both out. Show all games');
  await page.getByTestId('ww-clear').first().click();
  await expect(page.getByTestId('selection-label').first()).toHaveText('All 2025-26 games · based on 82 games · regular season');
  await expect(page).not.toHaveURL(/m=without/);
});

test('desktop: an old one-player link still opens right', async ({ page }) => {
  await page.goto('/team/ORL?s=2025-26&p=1630532&m=without');
  await settle(page);
  await expect(page.getByTestId('ww-groups')).toContainText('With F. Wagner: 34 games · Without: 48 games');
  await expectNoCutText(page, 'old link');
});
