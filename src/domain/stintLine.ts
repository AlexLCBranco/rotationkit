// RK-57 (shown on the private site only): a player's whole line in each stint: shots, threes, free throws, assists,
// rebounds, turnovers, steals and blocks, from the play-by-play events that name him. Nothing is estimated: a number whose
// stints do not add up to his box score is left out of the stints (`lineBox`).
//
// Stored as text (`PlayerGame.lineS`): one letter per event, the stints separated by commas, so a stint with a made
// two, a missed three and a rebound is "2yd".

import type { RawAction, RawBoxPlayer } from './raw.ts';
import type { Game, PlayerGame, Stint } from './types.ts';

/** Numbers of a line; every one is a count. */
export interface Line {
  fgm: number;
  fga: number;
  tpm: number;
  tpa: number;
  ftm: number;
  fta: number;
  ast: number;
  oreb: number;
  dreb: number;
  tov: number;
  stl: number;
  blk: number;
}
export type LineKey = keyof Line;

/** What each letter adds, in the order letters are written. */
const LETTERS: Record<string, readonly LineKey[]> = {
  '2': ['fgm', 'fga'],
  x: ['fga'],
  '3': ['fgm', 'fga', 'tpm', 'tpa'],
  y: ['fga', 'tpa'],
  '1': ['ftm', 'fta'],
  '0': ['fta'],
  a: ['ast'],
  d: ['dreb'],
  o: ['oreb'],
  t: ['tov'],
  s: ['stl'],
  b: ['blk'],
};
const ORDER = '2x3y10adotsb';

/** Box-score field of each number. */
const BOX: Record<LineKey, keyof RawBoxPlayer['statistics']> = {
  fgm: 'fieldGoalsMade',
  fga: 'fieldGoalsAttempted',
  tpm: 'threePointersMade',
  tpa: 'threePointersAttempted',
  ftm: 'freeThrowsMade',
  fta: 'freeThrowsAttempted',
  ast: 'assists',
  oreb: 'reboundsOffensive',
  dreb: 'reboundsDefensive',
  tov: 'turnovers',
  stl: 'steals',
  blk: 'blocks',
};
export const LINE_KEYS = Object.keys(BOX) as LineKey[];

const empty = (): Line => ({ fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, ast: 0, oreb: 0, dreb: 0, tov: 0, stl: 0, blk: 0 });

/** Who gets which letter from one play (a made shot can also give a team-mate an assist). */
export function lettersOf(a: RawAction): [player: number, letter: string][] {
  const out: [number, string][] = [];
  const add = (id: number | undefined, letter: string) => id && out.push([id, letter]);
  const made = a.shotResult === 'Made';
  if (a.actionType === '2pt') add(a.personId, made ? '2' : 'x');
  else if (a.actionType === '3pt') add(a.personId, made ? '3' : 'y');
  else if (a.actionType === 'freethrow') add(a.personId, made ? '1' : '0');
  else if (a.actionType === 'rebound') add(a.personId, a.subType === 'offensive' ? 'o' : 'd');
  else if (a.actionType === 'turnover') add(a.personId, 't');
  else if (a.actionType === 'steal') add(a.personId, 's');
  else if (a.actionType === 'block') add(a.personId, 'b');
  if (made && (a.actionType === '2pt' || a.actionType === '3pt')) add(a.assistPersonId, 'a');
  return out;
}

export const sortLetters = (s: string) => [...s].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).join('');

export function countLetters(s: string): Line {
  const n = empty();
  for (const c of s) for (const k of LETTERS[c] ?? []) n[k]++;
  return n;
}

/** Points from his made shots; null when they do not all add up to the box score. */
export function pointsOf(n: Partial<Line> | null): number | null {
  if (n?.fgm === undefined || n.tpm === undefined || n.ftm === undefined) return null;
  return 2 * n.fgm + n.tpm + n.ftm;
}

/** The box score's numbers, or undefined when it lacks any of them. */
export function boxLine(s: RawBoxPlayer['statistics']): Line | undefined {
  const n = empty();
  for (const k of LINE_KEYS) {
    const v = s[BOX[k]];
    if (typeof v !== 'number') return undefined;
    n[k] = v;
  }
  return n;
}

/** The box score's own value of every number that the stints do not add up to; undefined when all add up. */
export function lineDiffs(sum: Line, box: Line): Partial<Line> | undefined {
  const off = LINE_KEYS.filter((k) => sum[k] !== box[k]);
  return off.length ? Object.fromEntries(off.map((k) => [k, box[k]])) : undefined;
}

type HasLine = Pick<PlayerGame, 'stints' | 'lineS' | 'lineBox'>;

/** His numbers in a bar: `st` = one stint, or several joined over a break. Numbers that do not add up are left out. Null = this game has none. */
export function stintLineOf(g: Pick<Game, 'stintLine'> | undefined, p: HasLine | undefined, st: Stint): Partial<Line> | null {
  if (!g?.stintLine || !p) return null;
  const by = (p.lineS ?? '').split(',');
  const zero = st[0] === st[1];
  const n: Partial<Line> = countLetters(p.stints.map(([a, b], i) => ((zero ? a === st[0] && b === st[1] : b > a && a >= st[0] && b <= st[1]) ? (by[i] ?? '') : '')).join(''));
  for (const k of LINE_KEYS) if (p.lineBox && k in p.lineBox) delete n[k];
  return n;
}

/** His box score of the whole game (null = this game file does not have it). */
export function gameLineOf(g: Pick<Game, 'stintLine'>, p: HasLine): Line | null {
  return g.stintLine ? { ...countLetters(p.lineS ?? ''), ...p.lineBox } : null;
}

/** Added up over the games he played: `games` have the numbers, of `played`. */
export function lineTotals(games: Game[], player: number, team: string): { games: number; played: number; sum: Line } {
  const sum = empty();
  let n = 0;
  let played = 0;
  for (const g of games) {
    const p = g.players.find((x) => x.id === player && x.team === team);
    if (!p?.played || !p.stints.length) continue;
    played++;
    const l = gameLineOf(g, p);
    if (!l) continue;
    n++;
    for (const k of LINE_KEYS) sum[k] += l[k];
  }
  return { games: n, played, sum };
}
