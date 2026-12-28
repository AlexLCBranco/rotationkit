// RK-55 (private site): what a player does in each regulation quarter. Every game he played is in exactly one pattern per
// quarter, so the clocks of a line all come from the same games. (The public site keeps RK-31's boxes: `sitCells`.)

import { blowoutIntervals, median, type Selection } from './patterns.ts';
import { formatClock, periodEnd, periodStart, REG_PERIODS } from './time.ts';
import type { Stint } from './types.ts';

/** In the order that breaks a tie. "other" = in and out more often than any of the rest. */
export const PATTERN_KINDS = ['whole', 'rest', 'sits', 'enters', 'visit', 'none', 'other'] as const;
export type PatternKind = (typeof PATTERN_KINDS)[number];
export const isPatternKind = (s: unknown): s is PatternKind => (PATTERN_KINDS as readonly unknown[]).includes(s);

/** One quarter of one game: the pattern and its clocks in the order they are said (seconds since tip-off). */
export interface OneQuarter {
  kind: PatternKind;
  at: number[];
}

/** Clock noise in the stored stints (0.1 s rounding), as RK-34. */
const EPS = 0.5;
type Span = [number, number];

/** `spans` without the time in `cut`. */
const without = (spans: Span[], cut: readonly Span[]): Span[] =>
  cut.reduce((xs, [c, d]) => xs.flatMap(([a, b]): Span[] => ([[a, Math.min(b, c)], [Math.max(a, d), b]] as Span[]).filter(([x, y]) => y > x)), spans);
const seconds = (spans: Span[]) => spans.reduce((x, [a, b]) => x + b - a, 0);

/**
 * The pattern of one quarter. `skip` = time that does not count (blowout time when the filter hides it): changes in it
 * are not seen, and a quarter that ends in it ends where it begins.
 */
export function quarterPattern(stints: readonly Stint[], q: number, skip: readonly Span[] = []): OneQuarter {
  const from = periodStart(q);
  const counted = without([[from, periodEnd(q)]], skip);
  const to = counted.at(-1)?.[1] ?? from;
  const runs: Span[] = [];
  const his = stints.map(([a, b]): Span => [Math.max(a, from), Math.min(b, to)]).filter(([a, b]) => b > a);
  for (const [a, b] of without(his, skip).sort((x, y) => x[0] - y[0])) {
    const last = runs.at(-1);
    // off for no counted time (out and in at the same clock): one stretch
    if (last && seconds(without([[last[1], Math.max(a, last[1])]], skip)) <= EPS) last[1] = Math.max(last[1], b);
    else runs.push([a, b]);
  }
  const [first, last] = [runs[0], runs.at(-1)];
  if (!first || !last) return { kind: 'none', at: [] };
  const starts = first[0] <= from + EPS;
  const finishes = last[1] >= to - EPS;
  if (runs.length === 1) {
    if (starts && finishes) return { kind: 'whole', at: [] };
    if (starts) return { kind: 'sits', at: [first[1]] };
    return finishes ? { kind: 'enters', at: [first[0]] } : { kind: 'visit', at: [first[0], first[1]] };
  }
  return runs.length === 2 && starts && finishes ? { kind: 'rest', at: [first[1], last[0]] } : { kind: 'other', at: [] };
}

/** The games of one pattern, with their usual clocks (medians, rounded to 0:10). */
export interface PatternGames {
  kind: PatternKind;
  /** "Starts, rests 7:00 to 3:30, finishes", or with his own name (RK-60) "Mitchell minutes · 7:00 to 3:30". */
  words: string;
  /** The plain words, when `words` has his own name. */
  plain?: string;
  clocks: string[];
  games: string[];
}

/** RK-60: his own names; none or blank = the plain words. */
export type PatternNames = Partial<Record<PatternKind, string>>;
const named = (name: string, clocks: string[]) => [name, clocks.join(' to ')].filter(Boolean).join(' · ');

export function patternWords(kind: PatternKind, [a, b]: string[]): string {
  switch (kind) {
    case 'whole':
      return 'Whole quarter';
    case 'rest':
      return `Starts, rests ${a} to ${b}, finishes`;
    case 'sits':
      return `Starts, sits at ${a}`;
    case 'enters':
      return `Comes in at ${a}, finishes`;
    case 'visit':
      return `Comes in at ${a}, sits at ${b}`;
    case 'none':
      return 'Did not play it';
    case 'other':
      return 'In and out more often';
  }
}

/** The pattern without its clocks, for the chip over the rows: "starts, rests, finishes". */
export const PATTERN_NAMES: Record<PatternKind, string> = {
  whole: 'whole quarter',
  rest: 'starts, rests, finishes',
  sits: 'starts, sits',
  enters: 'comes in, finishes',
  visit: 'comes in, sits',
  none: 'did not play it',
  other: 'other',
};

export interface QuarterBox {
  period: number;
  /** Games he played: every one is in exactly one line. */
  of: number;
  /** At most `MAX_LINES` patterns seen in `MIN_GAMES` games or more, most games first; none with fewer games played. */
  lines: PatternGames[];
  /** The other games, by pattern: the box's last line, "Other". */
  other: PatternGames[];
  /** Hover / tap: every pattern with its count. */
  title: string;
}

export const MIN_GAMES = 3;
export const MAX_LINES = 3;

const QUARTERS = ['1st', '2nd', '3rd', '4th'];
export const gamesCount = (n: number) => `${n} game${n === 1 ? '' : 's'}`;
export const otherGames = (b: QuarterBox) => b.other.flatMap((p) => p.games);
const listed = (ps: PatternGames[]) => ps.flatMap((p) => [`${p.words} · ${gamesCount(p.games.length)}`, ...(p.plain ? [`   = ${p.plain}`] : [])]);

/** What the "Other" line stands for, one pattern a line. */
export const otherText = (b: QuarterBox) => listed(b.other).join('\n');

/** His four boxes over a selection, Q1 to Q4. */
export function quarterBoxes(sel: Selection, player: number, names: PatternNames = {}): QuarterBox[] {
  const his = sel.games.flatMap((g) => {
    const p = g.players.find((x) => x.id === player && x.team === sel.team);
    return p?.played && p.stints.length ? [{ id: g.id, stints: p.stints, skip: sel.filters.blowout ? blowoutIntervals(g) : [] }] : [];
  });
  return Array.from({ length: REG_PERIODS }, (_, i) => {
    const period = i + 1;
    const found = new Map<PatternKind, { games: string[]; at: number[][] }>();
    for (const g of his) {
      const { kind, at } = quarterPattern(g.stints, period, g.skip);
      const f = found.get(kind) ?? { games: [], at: [] };
      found.set(kind, f);
      f.games.push(g.id);
      at.forEach((t, k) => (f.at[k] ??= []).push(t));
    }
    const all = PATTERN_KINDS.flatMap((kind): PatternGames[] => {
      const f = found.get(kind);
      if (!f) return [];
      const clocks = f.at.map((ts) => formatClock(Math.round((periodEnd(period) - median(ts)) / 10) * 10));
      const plain = patternWords(kind, clocks);
      const name = names[kind]?.trim();
      return [{ kind, ...(name ? { words: named(name, clocks), plain } : { words: plain }), clocks, games: f.games }];
    }).sort((a, b) => b.games.length - a.games.length);
    const enough = his.length >= MIN_GAMES;
    const lines = enough ? all.filter((p) => p.kind !== 'other' && p.games.length >= MIN_GAMES).slice(0, MAX_LINES) : [];
    const other = all.filter((p) => !lines.includes(p));
    const title = enough
      ? [`${QUARTERS[i]} quarter, ${gamesCount(his.length)} he played:`, ...listed(lines), ...(lines.length && other.length ? ['Other:'] : []), ...listed(other)].join('\n')
      : `He played fewer than ${MIN_GAMES} games here: too few to say what he usually does in the ${QUARTERS[i]} quarter.`;
    return { period, of: his.length, lines, other, title };
  });
}

/** One line of one box, picked to see only its games. */
export interface PickedPattern {
  period: number;
  kind: PatternKind;
}
export const samePick = (a: PickedPattern | undefined, b: PickedPattern) => a?.period === b.period && a.kind === b.kind;

/** The games of a picked line. A pattern that has no line of its own now (other filters) still means its own games. */
export function pickedGames(boxes: QuarterBox[], { period, kind }: PickedPattern): Set<string> {
  const b = boxes.find((x) => x.period === period);
  if (!b) return new Set();
  return new Set(kind === 'other' ? otherGames(b) : [...b.lines, ...b.other].find((p) => p.kind === kind)?.games);
}

/** "Q4: starts, rests, finishes", or "Q4: Mitchell minutes". */
export const pickedName = ({ period, kind }: PickedPattern, names: PatternNames = {}) => `Q${period}: ${names[kind]?.trim() || PATTERN_NAMES[kind]}`;

/** The address form, "q4-rest". */
export const formatPick = ({ period, kind }: PickedPattern) => `q${period}-${kind}`;
export function parsePick(s: string | null): PickedPattern | undefined {
  const [, q, kind] = /^q([1-4])-(\w+)$/.exec(s ?? '') ?? [];
  return q && isPatternKind(kind) ? { period: Number(q), kind } : undefined;
}

/** What a line means in a whole sentence, for the "?" by the boxes. */
function sentence(p: PatternGames, period: number): string {
  const [a, b] = p.clocks;
  const did: Record<PatternKind, string> = {
    whole: 'played all of it',
    rest: `started it, sat down with about ${a} left, came back with about ${b} left and was still playing at the end`,
    sits: `started it, sat down with about ${a} left and did not come back`,
    enters: `came in with about ${a} left and was still playing at the end`,
    visit: `came in with about ${a} left and sat down again with about ${b} left`,
    none: 'did not play in it',
    other: 'went in and out more often',
  };
  return `"${p.words} · ${gamesCount(p.games.length)}" in Q${period} (the ${QUARTERS[period - 1]} quarter) = in ${gamesCount(p.games.length)} he ${did[p.kind]}.`;
}

/** The words of the "?": the clock, one example from the boxes shown (a rest if there is one), and what is left out. */
export function boxesHelp(boxes: QuarterBox[], blowoutHidden: boolean, more: string[] = []): string {
  const all = boxes.flatMap((b) => b.lines.map((p) => ({ p, period: b.period })));
  const ex = all.find((x) => x.p.kind === 'rest') ?? all.find((x) => x.p.clocks.length) ?? all[0];
  return [
    'The clock is the time left in the quarter: a quarter starts at 12:00 and ends at 0:00.',
    ...(ex ? [`Example: ${sentence(ex.p, ex.period)}`] : []),
    ...(blowoutHidden ? ['Blowout time is hidden, so what he does in it does not count: the quarter ends where blowout time starts.'] : []),
    ...more,
    `"—" = he played fewer than ${MIN_GAMES} games.`,
  ].join('\n');
}
