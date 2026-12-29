// RK-69 (private site): two sets of games one above the other. What differs between them in plain words: minutes, and per
// quarter when he first sits and when he comes back, from the numbers of the First change boxes (quarterPatterns.ts).

import { blowoutIntervals } from './patterns.ts';
import { MIN_GAMES, quarterPattern, type PatternKind, type QuarterBox } from './quarterPatterns.ts';
import { secondsIn } from './showPart.ts';
import { formatClock, formatDuration, periodEnd, periodStart } from './time.ts';
import type { Game } from './types.ts';

/** What he does in one quarter. `how`: over several games ("usually" = at least half of them), or in one game ("once"). */
export interface QuarterWay {
  kind: PatternKind;
  /** The clock left, "7:10", in the order of the pattern. */
  clocks: string[];
  how: 'usually' | 'most often' | 'once';
  /** One game: what the kind leaves out because blowout time is hidden. */
  cut?: boolean;
}

/** One half of the comparison: minutes a game (seconds) and his four quarters. `quarters` null = too few games; one null = no usual way. */
export interface CompareSide {
  min: number | null;
  quarters: (QuarterWay | null)[] | null;
}

/** The most common line of each First change box. */
export function usualSide(min: number | null, boxes: QuarterBox[]): CompareSide {
  if (!boxes.length || boxes[0]!.of < MIN_GAMES) return { min, quarters: null };
  return {
    min,
    quarters: boxes.map((b) => {
      const top = b.lines[0];
      return top ? { kind: top.kind, clocks: top.clocks, how: top.games.length * 2 >= b.of ? 'usually' : 'most often' } : null;
    }),
  };
}

/** One game he played, by the same rule (`blowout`: blowout time does not count). */
export function gameSide(g: Game, player: number, team: string, blowout: boolean, min: number): CompareSide {
  const stints = g.players.find((p) => p.id === player && p.team === team)?.stints ?? [];
  const skip = blowout ? blowoutIntervals(g) : [];
  return {
    min,
    quarters: [1, 2, 3, 4].map((q) => {
      const { kind, at } = quarterPattern(stints, q, skip);
      const on = secondsIn(stints, periodStart(q), periodEnd(q));
      const cut = (kind === 'whole' && on < periodEnd(q) - periodStart(q) - 1) || (kind === 'none' && on > 0);
      return { kind, clocks: at.map((t) => formatClock(periodEnd(q) - t)), how: 'once', ...(cut ? { cut } : {}) };
    }),
  };
}

/** "usually sits at 7:10 and comes back at 3:30"; one game: "played all 12 minutes". */
export function wayWords(w: QuarterWay | null): string {
  if (!w) return 'no usual way';
  const [a, b] = w.clocks;
  if (w.how === 'once') {
    const did: Record<PatternKind, string> = {
      whole: w.cut ? 'played all of it before blowout time' : 'played all 12 minutes',
      rest: `sat at ${a}, came back at ${b}`,
      sits: `sat at ${a}`,
      enters: `came in at ${a}`,
      visit: `came in at ${a}, sat at ${b}`,
      none: w.cut ? 'played it only in blowout time' : 'did not play it',
      other: 'went in and out more often',
    };
    return did[w.kind];
  }
  const does: Record<PatternKind, string> = {
    whole: 'plays the whole quarter',
    rest: `sits at ${a}, comes back at ${b}`,
    sits: `sits at ${a}`,
    enters: `comes in at ${a}`,
    visit: `comes in at ${a}, sits at ${b}`,
    none: 'does not play it',
    other: 'goes in and out more often',
  };
  return `${w.how} ${does[w.kind]}`;
}

/** Clocks closer than this are "about the same" (the site's buckets are 30 s too). */
export const SAME_SECONDS = 30;
const seconds = (clock: string) => {
  const [m, s] = clock.split(':').map(Number) as [number, number];
  return m * 60 + s;
};
const sameWay = (a: QuarterWay | null, b: QuarterWay | null) =>
  a === b || (!!a && !!b && a.kind === b.kind && !a.cut === !b.cut && a.clocks.every((c, i) => Math.abs(seconds(c) - seconds(b.clocks[i]!)) < SAME_SECONDS));

/** Who is who in the words: two players by name, the same player on top and below, or one game (first) against his usual (second). */
export type CompareNames = { with: 'player'; names: [string, string] } | { with: 'self' } | { with: 'game' };

/** The line between the halves, one idea per piece: minutes first, then only the quarters that differ. */
export function differences(a: CompareSide, b: CompareSide, who: CompareNames, periods: readonly number[] = [1, 2, 3, 4], part?: string): string[] {
  const out: string[] = [];
  if (a.min !== null && b.min !== null) {
    // (from the shown whole seconds, so the three numbers add up)
    const d = Math.floor(a.min + 1e-6) - Math.floor(b.min + 1e-6);
    const [x, y, more] = [formatDuration(a.min), formatDuration(b.min), formatDuration(Math.abs(d))];
    const head = part ? `Minutes in the ${part}` : 'Minutes';
    if (who.with === 'game') out.push(`${head}: usually ${y}, that night ${x}${d ? ` (${more} ${d > 0 ? 'more' : 'less'})` : ' (the same)'}`);
    else if (who.with === 'self') out.push(`${head} a game: ${x} on top, ${y} below${d ? ` (${more} more ${d > 0 ? 'on top' : 'below'})` : ' (the same)'}`);
    else out.push(`${head} a game: ${who.names[0]} ${x}, ${who.names[1]} ${y}${d ? ` (${more} more for ${who.names[d > 0 ? 0 : 1]})` : ' (the same)'}`);
  }
  if (!a.quarters || !b.quarters) {
    const few = who.with === 'player' ? who.names.filter((_, i) => ![a, b][i]!.quarters).join(' and ') : who.with === 'self' ? [!a.quarters && 'on top', !b.quarters && 'below'].filter(Boolean).join(' and ') : 'his usual';
    return [...out, `Quarters: too few games to say (${few}: fewer than ${MIN_GAMES} games played)`];
  }
  const said = periods.flatMap((q) => {
    const [x, y] = [a.quarters![q - 1]!, b.quarters![q - 1]!];
    if (sameWay(x, y)) return [];
    if (who.with === 'game') return [`Q${q}: ${wayWords(y)}, that night ${wayWords(x)}`];
    const [l, r] = who.with === 'self' ? ['on top', 'below'] : who.names;
    return [`Q${q}: ${l} ${wayWords(x)}; ${r} ${wayWords(y)}`];
  });
  return [...out, ...(said.length ? said : [periods.length > 1 ? 'Every quarter is about the same' : `Q${periods[0]} is about the same`])];
}
