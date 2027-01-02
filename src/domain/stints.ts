// Display helpers for stints.

import type { PlayerGame, Stint } from './types.ts';
import { formatDuration, periodAt, periodEnd, REG_PERIODS } from './time.ts';

/**
 * Points he scored in this stint (one of `p.stints`, matched by identity, else by start/end), or null when the game file
 * has no points per stint (`Game.stintPts`, files normalized before they existed).
 */
export function stintPoints(p: PlayerGame, st: Stint, hasStintPts: boolean | undefined): number | null {
  if (!hasStintPts) return null;
  let k = p.stints.indexOf(st);
  if (k < 0) k = p.stints.findIndex((x) => x[0] === st[0] && x[1] === st[1]);
  return k < 0 ? null : (p.ptsS?.[k] ?? 0);
}

/** " · 8 pts" for readouts; "" without data. */
export const ptsText = (pts: number | null | undefined) => (pts === null || pts === undefined ? '' : ` · ${pts} pt${pts === 1 ? '' : 's'}`);

/** Merge stints that continue across a period boundary (end === next start) into one, summing +/- and fouls. */
export function mergeContinuous(stints: Stint[]): Stint[] {
  return mergeContinuousPts(stints, null).stints;
}

/** Same, carrying points per stint (parallel to `stints`; null = no data) through the merge. */
export function mergeContinuousPts(stints: Stint[], pts: number[] | null): { stints: Stint[]; pts: number[] | null } {
  const out: Stint[] = [];
  const outPts: number[] = [];
  stints.forEach((s, i) => {
    const last = out[out.length - 1];
    const p = pts?.[i] ?? 0;
    if (last && last[1] === s[0] && s[1] > s[0] && last[1] > last[0]) {
      const fouls = [...(last[3] ?? []), ...(s[3] ?? [])];
      out[out.length - 1] = [last[0], s[1], last[2] + s[2], ...(fouls.length ? [fouls] : [])] as Stint;
      outPts[outPts.length - 1]! += p;
    } else {
      out.push([...s] as Stint);
      outPts.push(p);
    }
  });
  return { stints: out, pts: pts ? outPts : null };
}

// ---------- RK-5: a stint that runs across a quarter (or OT) break, in parts ----------

/** One quarter's piece of a stint. */
export interface StintPart {
  a: number;
  b: number;
  period: number;
}

/** A (merged) stint cut at each period break it crosses; a stint inside one period is one part. */
export function stintParts(st: Stint): StintPart[] {
  const [a, b] = st;
  if (b <= a) return [{ a, b, period: periodAt(a + 0.05) }];
  const out: StintPart[] = [];
  let x = a;
  while (x < b) {
    const period = periodAt(x + 0.05);
    const end = Math.min(b, periodEnd(period));
    out.push({ a: x, b: end, period });
    x = end;
  }
  return out;
}

const periodName = (p: number) => (p <= REG_PERIODS ? `Q${p}` : p === REG_PERIODS + 1 ? 'OT' : `${p - REG_PERIODS}OT`);

/** "18:54 — Q2 6:54, Q3 12:00" for a stint crossing a break; the plain "18:54" otherwise. */
export function stintSplitText(st: Stint): string {
  const parts = stintParts(st);
  const total = formatDuration(st[1] - st[0]);
  return parts.length < 2 ? total : `${total} — ${parts.map((p) => `${periodName(p.period)} ${formatDuration(p.b - p.a)}`).join(', ')}`;
}

/** What a bar says: how long it is, or (RK-53, zoomed) the clock it ran from and to. */
export type BarWords = (a: number, b: number) => string;
export const lengthWords: BarWords = (a, b) => formatDuration(b - a);

/**
 * The one label of a (merged) stint (RK-72: also when it runs over a quarter's end), or null when it does not fit inside.
 * `barPx` = the bar's width, gaps it crosses included; `textPx(text)` = width a label needs; `minPx` = narrowest bar
 * that gets any label. Points (`pts`, shown when not null) are added when they fit ("12:00 · 17p").
 */
export function barLabel(st: Stint, barPx: number, pts: number | null, textPx: (t: string) => number, minPx: number, words: BarWords = lengthWords): string | null {
  const text = words(st[0], st[1]);
  if (barPx < Math.max(minPx, textPx(text))) return null;
  const long = pts === null ? null : `${text} · ${pts}p`;
  return long && barPx >= textPx(long) ? long : text;
}

// ---------- RK-38: a short bar's time outside it ----------

/** Shortest stint that gets a visible time without hovering; shorter ones: hover / tap only. */
export const OUTSIDE_MIN_SECONDS = 20;
/** Free pixels between a bar and a label outside it, and between two labels. */
const OUT_GAP = 3;

/** A bar with no time inside it. */
export interface Unlabelled {
  /** Index of its bar in the row. */
  bar: number;
  a: number;
  b: number;
  /** Points to add when they fit (null = none). */
  pts: number | null;
}

/** The bars that have no time inside (`labs[i]` = barLabel of `stints[i]`). */
export const unlabelled = (stints: Stint[], labs: (string | null)[], pts: (number | null)[]): Unlabelled[] =>
  stints.flatMap((st, bar) => (labs[bar] === null ? [{ bar, a: st[0], b: st[1], pts: pts[bar] ?? null }] : []));

/** Where moments stand on the row: a QuarterScale. */
export interface RowScale {
  x(t: number): number;
  xEnd(t: number): number;
  width: number;
}

export interface OutLabel {
  /** Index of its bar in the row, and the start of that bar. */
  bar: number;
  a: number;
  text: string;
  /** Right of the bar, left of it, or above it in small type. */
  side: 'right' | 'left' | 'above';
  x: number;
  w: number;
}

/**
 * Labels for the bars with no time inside (`items`, see `unlabelled`), in the order of tries: right of the bar
 * when the gap to the next bar holds it, else left of it, else just above it (`smallPx` measures the small type).
 * `stints` = every bar of the row (what labels must not cover). Points are added only when they still fit. Bars
 * under OUTSIDE_MIN_SECONDS get none. Labels never overlap a bar or each other; one with no room anywhere is left
 * out (the hover / tap text still has it).
 */
export function outsideLabels(
  items: Unlabelled[],
  stints: Stint[],
  scale: RowScale,
  textPx: (t: string) => number,
  smallPx: (t: string) => number,
  /** RK-53: what a label says. */
  words: BarWords = lengthWords,
): OutLabel[] {
  const { width } = scale;
  const bar = (a: number, b: number): [number, number] => [scale.x(a), scale.x(a) + Math.max(3, b > a ? scale.xEnd(b) - scale.x(a) : 0)];
  const row = stints.map(([a, b]) => bar(a, b));
  const above: [number, number][] = [];
  const free = (x: number, w: number, occ: [number, number][]) => x >= 0 && x + w <= width && occ.every(([a, b]) => x + w + OUT_GAP <= a || x >= b + OUT_GAP);
  const out: OutLabel[] = [];
  for (const it of items) {
    const dur = it.b - it.a;
    if (dur < OUTSIDE_MIN_SECONDS) continue;
    const min = words(it.a, it.b);
    const texts = it.pts === null ? [min] : [`${min} · ${it.pts}p`, min];
    const [x0, x1] = bar(it.a, it.b);
    const w0 = x1 - x0;
    const place = (side: OutLabel['side'], text: string, x: number, w: number, occ: [number, number][]) => {
      occ.push([x, x + w]);
      out.push({ bar: it.bar, a: it.a, text, side, x, w });
    };
    const tryRow = () => {
      for (const side of ['right', 'left'] as const)
        for (const text of texts) {
          const w = textPx(text);
          const x = side === 'right' ? x0 + w0 + OUT_GAP : x0 - OUT_GAP - w;
          if (free(x, w, row)) return place(side, text, x, w, row), true;
        }
      return false;
    };
    if (tryRow()) continue;
    for (const text of texts) {
      const w = smallPx(text);
      const centre = Math.max(0, Math.min(width - w, x0 + w0 / 2 - w / 2));
      // Centred over the bar, else moved sideways (at most its own width) past a label already up there.
      const cands = [centre, ...above.flatMap(([a, b]) => [b + OUT_GAP, a - OUT_GAP - w])].filter((x) => Math.abs(x - centre) <= w && free(x, w, above));
      if (cands.length) {
        place('above', text, cands.reduce((best, x) => (Math.abs(x - centre) < Math.abs(best - centre) ? x : best)), w, above);
        break;
      }
    }
  }
  return out;
}

/**
 * RK-53: where a row's closing words ("sat the rest · up 24") go: right after the last bar and its label, else above
 * the bars at the right end, clear of the labels there; null when neither has room.
 */
export function closingPlace(lastEndPx: number, labels: OutLabel[], w: number, smallW: number, width: number): { x: number; side: 'row' | 'above' } | null {
  const x = Math.max(0, lastEndPx, ...labels.filter((l) => l.side !== 'above').map((l) => l.x + l.w)) + 8;
  if (x + w <= width) return { x, side: 'row' };
  let y = width - smallW;
  for (const l of labels.filter((o) => o.side === 'above').sort((p, q) => q.x - p.x)) if (l.x + l.w + OUT_GAP > y) y = Math.min(y, l.x - OUT_GAP - smallW);
  return y >= 0 ? { x: y, side: 'above' } : null;
}
