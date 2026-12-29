// RK-62: every sentence that explains how to read a page, once. The public site writes them on the page; the private site
// has them behind a small "?" beside the thing they explain (word for word, TipQ / HelpLink `says`) and, all together,
// on "How to read this" (`EXPLAINED`). Numbers come from the settings, never retyped. A new explaining line goes here.

import { CLOSE_GAME, PATTERN_CONFIG, TEAM_PATTERN } from '../domain/config.ts';
import { USUAL_MIN_GAMES } from '../domain/leaders.ts';
import { MISSED_TITLE } from '../domain/nextGame.ts';
import { RR } from '../domain/restReturn.ts';
import { formatMin } from './labels.ts';
import { IN_KIT } from './kit.ts';
import { IS_PRIVATE, SITE_TAGLINE } from './site.ts';

/** The page keeps names, counts and what the filters picked; the explaining goes behind "?" (private site, not the whiteboard). */
export const TIDY: boolean = IS_PRIVATE && !IN_KIT;

const B = PATTERN_CONFIG.blowout;
export const GARBAGE_RULE = `In the 4th quarter and overtime, with under ${B.underSecondsLeft / 60}:00 left in the period, while the margin is ${B.margin}+ (its minutes and the points scored in it). The 3rd quarter never counts as garbage time.`;
export const GARBAGE_OUT = `Garbage time left out: ${GARBAGE_RULE.charAt(0).toLowerCase() + GARBAGE_RULE.slice(1)}`;

// Home
export const Q4_LEADERS = "Regulation 4th quarter only (overtime never counts), all of the day's finished games; ties at 10th all shown.";
export const cardFive = (ot: boolean) => `On court at the end of regulation${ot ? ' (before OT)' : ''}`;

// A game
export const FOUL_COLORS = '(thresholds adjust per quarter)';
export const chartHint = (phone: boolean) =>
  phone ? 'Tap a row for both lineups at that moment; drag the clock handle to move it.' : 'Hover a row for both lineups at that moment; click to pin it.';
export const LIVE_HOW = 'LIVE = this game is being played now. The bars grow about once a minute while you look at this page. When the game is over, the full data takes its place, usually within an hour.';
export const DATA_NOTE = 'Stints and minutes below come from play-by-play and are used in patterns.';
export const q4Chart = (ot: boolean) => `4th quarter${ot ? ' + overtime' : ''} only · closers first · hover for both lineups, click to pin`;
export const Q4_STORY = 'Hover a sentence to see the moment on the chart; click to pin it.';

// Averages
export const TYPICAL = '(stretches he plays in at least half of his games)';
export const typicalBars = (several: boolean, ot: boolean, phone: boolean) =>
  `${several ? `bars under ${formatMin(TEAM_PATTERN.minBarSeconds)} not drawn · ` : ''}${phone ? 'tap' : 'hover'} a bar for exact counts${ot ? ' · Overtime is not shown here.' : ''}`;
export const NO_STRETCH = 'No regular stretch';
export const NO_STRETCH_WHY = `${NO_STRETCH} — his minutes move around (hover for counts)`;
export const heatHint = (phone: boolean) => `${phone ? 'Tap' : 'Hover or tap'} a strip for details.`;
export const gameByGame = (n: number, ot: boolean, phone: boolean) =>
  `his actual stints in the last ${n} game${n === 1 ? '' : 's'} of this selection, newest on top · ${phone ? 'tap' : 'click'} a strip to open the game${ot ? ' · overtime is not shown (MIN includes it)' : ''}`;
export const SQUARES = 'newest first · bars: games played only';
export const GARBAGE_MINUTES = 'garbage-time minutes excluded (fouls always count)';
export const CLOSERS = `(margin ≤ ${CLOSE_GAME.margin} at some point in the last ${CLOSE_GAME.lastSeconds / 60}:00 of Q4 or in overtime)`;
export const CLOSE_GAMES = 'newest first · click one for its 4th quarter';
export const ESTIMATED = 'some games have no official inactive list';
export const FLAGGED = '(shown in the player and game views)';
export const lastGameNote = (season: string, hasData: boolean) => `The latest game of the ${season} season${hasData ? ' that has data' : ''}. The filters on the left do not change it.`;
export const KEEP_ROW = 'Click his row to keep him here.';
export const LET_GO = 'Click his row again, or press Esc, to let go.';

// Leaders
export const PER_GAME = 'per game played';
export const atLeast = (need: string) => `players with at least ${need}`;
export const nightNote = (season: string, noGarbage: boolean) => [
  `one line per player. ${noGarbage ? 'Garbage time is left out.' : 'Garbage time is counted.'} USG% is for the whole game.`,
  `"Usually" = what he does per game in the ${season} regular season, counted the same way. "new" = fewer than ${USUAL_MIN_GAMES} games so far.`,
];
export const TAP_LINE = 'Tap a line for his other numbers.';
export const fullQ4Note = (all12: boolean) => `Players on court for ${all12 ? 'the entire regulation 4th quarter (12:00)' : 'at least 11:00 of the regulation 4th quarter'}. Overtime never counts.`;
export const FULLQ4_NO_BLOWOUTS = 'Games with 4th-quarter garbage time are left out (they count neither as played nor as full).';
export const REST_RULE = `A game counts when he is on the court as the 4th quarter starts (12:00), sits down, comes back in the same quarter and is still on the court for the last ${RR.lastSeconds / 60}:00, in a close game (the score was ${CLOSE_GAME.margin} points or less apart at some point in the last ${CLOSE_GAME.lastSeconds / 60}:00 of the 4th or in overtime).`;
export const MAIN_PLAYERS = `Main players = each team's ${RR.topPerTeam} players with the most minutes per game`;
export const REST_CLOCKS = 'the times are the clock in the 4th quarter.';
export const REST_GAMES = 'newest first · tap one for its 4th quarter';

// A player
export const ROSTER_MINUTES = 'Minutes per game this season';
export const COMPARE_USUAL = '"Usual" = the times he is on the court in at least half of the games he played. Overtime is not in it.';
export const COMPARE_LINE = `Only what is different is listed. Two clocks less than 0:30 apart count as the same. "Usually" = in at least half of his games. "Most often" = in fewer than half, but nothing else happens more. The clock is the time left in the quarter: a quarter starts at 12:00 and ends at 0:00.`;
export const COMPARE_NIGHT = 'The game on top is not counted in his usual below.';

/** "How to read this": what every "?" says, page by page (the usual filters' words). */
export const explained = (season: string): [string, string[]][] => [
  ['Home', [SITE_TAGLINE, cardFive(true), Q4_LEADERS]],
  ['A game', [FOUL_COLORS, chartHint(false), DATA_NOTE, LIVE_HOW]],
  ['4th quarter of a game', [q4Chart(true), Q4_STORY]],
  ['Averages', [TYPICAL, typicalBars(true, true, false), NO_STRETCH_WHY, heatHint(false), gameByGame(5, true, false), SQUARES, GARBAGE_MINUTES, CLOSERS, CLOSE_GAMES, ESTIMATED, FLAGGED, MISSED_TITLE, lastGameNote(season, false), KEEP_ROW, LET_GO]],
  ['Leaders', [PER_GAME, atLeast('3 of the last 5'), GARBAGE_OUT, ...nightNote(season, true), TAP_LINE]],
  ['Leaders: full 4th quarters', [fullQ4Note(true), FULLQ4_NO_BLOWOUTS]],
  ['Leaders: rest and return', [REST_RULE, MAIN_PLAYERS, REST_CLOCKS, REST_GAMES]],
  ['A player', [ROSTER_MINUTES, COMPARE_USUAL, COMPARE_LINE, COMPARE_NIGHT]],
];
