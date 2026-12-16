// Shared by the RK-9 … RK-16 specs (desktop and phone).

import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GameIndexEntry, ScheduleEntry } from '../src/domain/types.ts';

export const index = (season: string) => JSON.parse(readFileSync(`data/${season}/index.json`, 'utf8')) as GameIndexEntry[];
export const schedule = (season: string) => JSON.parse(readFileSync(`data/${season}/schedule.json`, 'utf8')) as ScheduleEntry[];
export const CURRENT = '2026-27';

export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && !m.location().url.includes('cdn.nba.com') && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

export async function settle(page: Page) {
  await expect(page.getByTestId('header')).toBeVisible();
  await expect(page.locator('.page.muted')).toHaveCount(0);
  await expect(page.getByText('Loading…')).toHaveCount(0);
}

export async function noSidewaysScroll(page: Page, what = '') {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw, `${what}: the page must not scroll sideways`).toBeLessThanOrEqual(cw);
}

/** One screen per place in the menu (plus the 4th-quarter view and a player page). */
export const PLACES: [string, string][] = [
  ['games', '/game/0022500020?t=IND&s=2025-26'],
  ['q4', '/q4/0022500020?t=IND&s=2025-26'],
  ['by-day', '/games?view=day&date=2025-11-10&s=2025-26'],
  ['averages', '/team/ORL?s=2025-26'],
  ['player', '/player/ORL/1631094?s=2025-26'],
  ['leaders', '/leaders?s=2025-26'],
  ['full-q4', '/fullq4?s=2025-26'],
  ['q4rest', '/q4rest?s=2025-26'],
  ['help', '/help'],
];

export const FOOTER_NOTICE = 'Unofficial fan site. Not affiliated with or endorsed by the NBA. Data, logos and player photos: NBA.com.';

/** RK-17: the tables that show a Team column, with their row test id; today's row heights (before RK-17) per project. */
export const TEAM_TABLES: [string, string, string][] = [
  ['By day leaders', '/games?view=day&date=2025-11-10&s=2025-26', 'dv-leader'],
  ['Leaders', '/leaders?s=2025-26', 'leaders-row'],
  ['Full Q4', '/fullq4?s=2025-26', 'fq-row'],
];
export const ROW_HEIGHT_BEFORE_RK17 = { desktop: 35.8, phone: 35.8 };

/** RK-17: every Team cell has a picture labelled with the team's full name (the logo, or its colour block if the logo
 * cannot load), next to the three letters; no colour-block `.swatch` is left; rows are no taller than before. */
export async function checkTeamCells(page: Page, rowId: string, maxRowHeight: number) {
  const rows = page.getByTestId(rowId);
  await expect(rows.first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.swatch')).toHaveCount(0);
  const cells = await rows.evaluateAll((els) =>
    els.map((tr) => {
      const link = tr.querySelector('td [data-testid=team-link]') as HTMLElement | null;
      const td = link?.closest('td');
      const pic = td?.querySelector('img, [role=img]') as HTMLElement | null;
      const label = pic ? (pic.getAttribute('alt') ?? pic.getAttribute('aria-label')) : null;
      return { team: link?.getAttribute('data-team') ?? null, text: link?.textContent ?? null, label, height: tr.getBoundingClientRect().height };
    }),
  );
  expect(cells.length).toBeGreaterThan(0);
  const { teamName } = await import('../src/app/teams.ts');
  for (const c of cells) {
    expect(c.team, 'every row has a team link').not.toBeNull();
    expect(c.text).toBe(c.team);
    expect(c.label, `${c.team}: picture labelled with the team name`).toBe(teamName(c.team!));
    expect(c.height, `${c.team}: row height`).toBeLessThanOrEqual(maxRowHeight + 0.5);
  }
}

/** RK-22: open a team picker (button) and pick a team in its panel; '' = its "no team" choice. */
export async function pickTeam(page: Page, testId: string, tri: string, tap = false) {
  const btn = page.getByTestId(`${testId}-button`);
  await (tap ? btn.tap() : btn.click());
  const item = page.getByTestId(`${testId}-panel`).locator(`[data-value="${tri}"]`);
  await (tap ? item.tap() : item.click());
  await expect(page.getByTestId(`${testId}-panel`)).toHaveCount(0);
}

/** RK-23: pages with page rows. */
/** [page, address, has a View row] */
export const ROW_PAGES: [string, string, boolean][] = [
  ['Games', '/game/0022500020?t=IND&s=2025-26', true],
  ['By day', '/games?view=day&date=2025-11-10&s=2025-26', false],
  ['Averages', '/team/ORL?s=2025-26', false],
  ['Leaders', '/leaders?s=2025-26', true],
  ['Full Q4', '/fullq4?s=2025-26', true],
  ['Player', '/player/ORL/1631094?s=2025-26', false],
];

/** RK-24: open the game chart's ⚙ Settings (Foul trouble colors, Usual, Compact, readout); does nothing if open. */
export async function openSettings(page: Page) {
  const panel = page.getByTestId('readout-settings-panel');
  if (!(await panel.isVisible())) await page.getByTestId('readout-settings').click();
  await expect(panel).toBeVisible();
}

/** RK-28: no text on the page is cut with "…" (text-overflow: ellipsis on a box narrower than its text), and no style
 * rule of the site asks for "…" at all. */
export async function expectNoCutText(page: Page, what = '') {
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll('body *')]
      .filter((e) => e.getClientRects().length && getComputedStyle(e).textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 0.5)
      .map((e) => `${(e as HTMLElement).className}: ${e.textContent?.slice(0, 60)}`),
  );
  expect(cut, `${what}: cut text`).toEqual([]);
  const rules = await page.evaluate(() =>
    [...document.styleSheets].flatMap((s) => {
      try {
        return [...s.cssRules].map((r) => r.cssText).filter((t) => /text-overflow:\s*ellipsis/.test(t));
      } catch {
        return [];
      }
    }),
  );
  expect(rules, `${what}: style rules with "…"`).toEqual([]);
}

/** RK-28: the pages the route screenshots visit (desktop places + phone routes), plus the pages where cut text was seen
 * live (2026-27: ATL @ POR on Dec 12, Nickeil Alexander-Walker's page, Home on Dec 12). [name, address, tab to open] */
export const ATL_GAME = '0022600348'; // POR 114, ATL 121 on 2026-12-12
export const NAW = 1629638; // Nickeil Alexander-Walker
export const NO_CUT_ROUTES: [string, string, string?][] = [
  ['home', '/'],
  ['home-dec-12', '/?date=2026-12-12&s=2026-27'],
  ['by-day', '/games?view=day&date=2025-11-10&s=2025-26'],
  ['games', '/game/0022500020?t=IND&s=2025-26'],
  ['games-atl', `/game/${ATL_GAME}?t=ATL&s=2026-27`],
  ['q4', '/q4/0022500020?t=IND&s=2025-26'],
  ['q4-atl', `/q4/${ATL_GAME}?t=ATL&s=2026-27`],
  ['averages', '/team/ORL?s=2025-26'],
  ['averages-heat-map', '/team/ORL?s=2025-26', 'Heat map'],
  ['averages-game-by-game', '/team/ORL?s=2025-26', 'Game by game'],
  ['averages-matchup', '/team/ORL?s=2025-26&w=10&vs=BOS'],
  ['averages-atl', '/team/ATL?s=2026-27'],
  ['averages-atl-game-by-game', '/team/ATL?s=2026-27', 'Game by game'],
  ['averages-with-usage', '/team/PHI?s=2025-26'],
  ['player', '/player/ORL/1631094?s=2025-26'],
  ['player-with-dnp-reasons', '/player/IND/1630174?s=2025-26'],
  ['player-two-teams', '/player/LAC/201935?s=2025-26'],
  ['player-naw', `/player/ATL/${NAW}?s=2026-27`],
  ['leaders', '/leaders?s=2025-26'],
  ['leaders-by-usage', '/leaders?s=2025-26&sort=usg'],
  ['full-q4', '/fullq4?s=2025-26'],
  ['help', '/help'],
  ['deep-link', '/?game=0022500020'],
];
