// RK-41: shared by e2e/private-boxscore.spec.ts and e2e/phone-private-boxscore.spec.ts (private build only).

import { expect, type Page } from '@playwright/test';
import { index } from './helpers.ts';

export const TIP = "Open this game's box score on Hoops Junkie (new tab)";
export const GAME = '/game/0022600092?t=POR';
export const GAME_URL = 'https://hoopsjunkie.io/games/2026-10-21/phx-vs-por'; // ET date (02:00 UTC Oct 22)
// Stephon Castle's Game by game list (RK-39's case).
export const PLAYER = '/player/SAS/1642264?s=2026-27&p=1628368,1642844&m=without';

/** The address the button of game `id` must have, from the committed index. */
export function expectedUrl(id: string) {
  const e = index(`20${id.slice(3, 5)}-${String(Number(id.slice(3, 5)) + 1).padStart(2, '0')}`).find((g) => g.id === id)!;
  return `https://hoopsjunkie.io/games/${e.date}/${e.away.toLowerCase()}-vs-${e.home.toLowerCase()}`;
}

export async function checkButton(page: Page, b: ReturnType<Page['getByTestId']>, href: string) {
  await expect(b).toHaveAttribute('href', href);
  await expect(b).toHaveAttribute('target', '_blank');
  await expect(b).toHaveAttribute('rel', /noopener/);
  await expect(b).toHaveAttribute('title', TIP);
}

/** Each player row's button points at that row's game; clicking the row's date still opens the rotation page here. */
export async function checkPlayerRows(page: Page) {
  const rows = page.getByTestId('game-row');
  await expect(rows.first()).toBeVisible();
  const n = await rows.count();
  for (let i = 0; i < Math.min(n, 5); i++) {
    const row = rows.nth(i);
    const id = (await row.locator('.pv-when a.link').getAttribute('href'))!.match(/\/game\/(\d+)/)![1]!;
    await checkButton(page, row.getByTestId('box-score'), expectedUrl(id));
  }
  const first = rows.first();
  const id = (await first.locator('.pv-when a.link').getAttribute('href'))!.match(/\/game\/(\d+)/)![1]!;
  await first.locator('.pv-when a.link').click();
  await expect(page).toHaveURL(new RegExp(`/game/${id}`));
}
