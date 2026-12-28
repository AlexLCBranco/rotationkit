// RK-61: the same steps on a computer and on a phone.

import { expect, type Page } from '@playwright/test';
import { CURRENT, expectNoCutText, noSidewaysScroll, settle, trackErrors } from './helpers.ts';
import { HIM, PAGE, withStars } from './mine.ts';

const LONG = 'Sits at the start of the 4th when the lead is big, comes back only if the other team gets close again; averylongwordwithnospacesinitatallsothatitmustbreak';

export async function noteRoundTrip(page: Page, shot: string) {
  const errors = trackErrors(page);
  await withStars(page, [HIM]);
  await page.goto(PAGE);
  await settle(page);
  const notes = page.getByTestId('note');
  const box = page.getByTestId('note-box');
  const add = async (text: string) => {
    await page.getByTestId('note-add').click();
    await expect(box).toBeFocused();
    await box.fill(text);
  };
  await add('first');
  await box.press('Enter');
  await expect(box).toHaveCount(0);
  await expect(notes).toHaveText(/^first [A-Z][a-z]{2} \d+×$/);
  // a click outside saves
  await add(LONG);
  await page.getByTestId('player-title').click({ position: { x: 5, y: 5 } });
  await expect(box).toHaveCount(0);
  await expect(notes).toHaveCount(2);
  await expect(notes.first()).toContainText(LONG); // newest first
  await noSidewaysScroll(page, 'long note');
  await expectNoCutText(page, 'long note');
  expect(await notes.first().evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  // a click on a note changes it; Esc leaves it as it was
  await notes.nth(1).getByTestId('note-text').click();
  await expect(box).toHaveValue('first');
  await box.fill('changed');
  await box.press('Enter');
  await expect(notes.nth(1)).toContainText('changed');
  await notes.nth(1).getByTestId('note-text').click();
  await box.fill('no');
  await box.press('Escape');
  await expect(notes.nth(1)).toContainText('changed');
  await page.screenshot({ path: `screenshots/${shot}.png` });
  // delete, and back
  await notes.nth(1).hover();
  await notes.nth(1).getByTestId('note-delete').click();
  await expect(notes).toHaveCount(1);
  return { errors, notes, box, add };
}

/** The dot by his name (on a team-mate's page and on Home) says the newest note. */
export async function dots(page: Page) {
  const newest = new RegExp('^Your note, [A-Z][a-z]{2} \\d+: Sits at the start');
  await page.goto('/');
  await settle(page);
  await expect(page.locator(`[data-testid=my-player][data-player="${HIM}"]`).getByTestId('note-dot')).toHaveAttribute('title', newest);
  await page.goto(`/player/MIA/1628389?s=${CURRENT}`);
  await settle(page);
  if (await page.getByTestId('roster-toggle').count()) await page.getByTestId('roster-toggle').click();
  await expect(page.locator(`[data-testid=roster-player][data-player="${HIM}"]`).getByTestId('note-dot')).toHaveAttribute('title', newest);
  await expect(page.getByTestId('roster').getByTestId('note-dot')).toHaveCount(1);
  await expect(page.getByTestId('note')).toHaveCount(0); // another player: not his notes
}
