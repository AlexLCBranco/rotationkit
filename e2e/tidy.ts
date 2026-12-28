// RK-62: the pages, their first row of content, and the "?" each one has instead of a sentence.

import { ATL_GAME, CURRENT } from './helpers.ts';
import { explained } from '../src/app/explain.ts';

/** [page, address, its first row of content, tab to open] */
export const TIDY_PAGES: [string, string, string, string?][] = [
  ['Home', '/', '[data-testid=home-teams] [data-value]'],
  ['a game', `/game/${ATL_GAME}?t=ATL&s=${CURRENT}`, '[data-testid=gc-player-row]'],
  ['its 4th quarter', `/q4/${ATL_GAME}?t=ATL&s=${CURRENT}`, '[data-testid=q4-row]'],
  ['Averages', '/team/ORL?s=2025-26', '[data-testid=player-row]'],
  ['Averages, heat map', '/team/ORL?s=2025-26', '[data-testid=player-row]', 'Heat map'],
  ['Averages, game by game', '/team/ORL?s=2025-26', '[data-testid=player-row]', 'Game by game'],
  ['Leaders, last night', '/leaders', '[data-testid=night-row]'],
  ['Leaders, last 10', '/leaders?s=2025-26&w=10', '[data-testid=leaders-row]'],
  ['Leaders, full Q4', '/fullq4?s=2025-26&nb=1', '[data-testid=fq-row]'],
  ['Leaders, rest and return', '/q4rest?s=2025-26', '[data-testid=rr-row]'],
  ['a player', '/player/ORL/1631094?s=2025-26', '[data-testid=game-row] .pv-game'],
];

/** The sentences that left the pages: long enough to be no name of a thing. */
export const SENTENCES = explained(CURRENT).flatMap(([, lines]) => lines).filter((l) => l.length > 24);
