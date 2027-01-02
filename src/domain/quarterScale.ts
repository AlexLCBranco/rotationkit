// RK-72: where a moment of the game stands on a chart whose quarters are separate blocks. Every chart that draws a game
// across its quarters asks this one scale, and so do the quarter boxes and names over it, so they line up by themselves.
// Inside a block time runs evenly, with the same pixels per second in every block.

import { stintParts, type StintPart } from './stints.ts';
import { periodAt, periodEnd, periodLength, periodStart } from './time.ts';

/** Pixels between two quarters, and between the two halves. */
export interface QuarterGaps {
  gap: number;
  half: number;
}
export const QUARTER_GAPS: Record<'desktop' | 'phone', QuarterGaps> = { desktop: { gap: 6, half: 12 }, phone: { gap: 3, half: 6 } };
/** One unbroken strip (the Q4 view: one quarter and its overtime). */
export const NO_GAPS: QuarterGaps = { gap: 0, half: 0 };

export interface QuarterBlock {
  period: number;
  /** Seconds since tip-off. */
  a: number;
  b: number;
  /** Free pixels right before this block (0 for the first one), and all of them up to here. */
  before: number;
  off: number;
}

const round = (x: number) => Math.round(x * 1e6) / 1e6;

export class QuarterScale {
  readonly blocks: QuarterBlock[] = [];
  /** All gaps together (px). */
  readonly gapPx: number;
  readonly total: number;

  /** `from`: where the chart starts, at a period's start. `width` (px) only for `k`, `x`, `tAt` and `labelX`. */
  constructor(
    readonly periods: number,
    gaps: QuarterGaps,
    readonly from = 0,
    readonly width = 0,
  ) {
    let off = 0;
    for (let period = periodAt(from + 0.05); period <= periods; period++) {
      const before = !this.blocks.length ? 0 : period === 3 ? gaps.half : gaps.gap;
      off += before;
      this.blocks.push({ period, a: periodStart(period), b: periodEnd(period), before, off });
    }
    this.gapPx = off;
    this.total = periodEnd(periods) - from;
  }

  /** The period a moment is drawn in: on a break, the one that starts there. */
  private block(t: number, period = periodAt(t + 0.05)): QuarterBlock {
    return this.blocks.find((b) => b.period === period) ?? (t <= this.from ? this.blocks[0]! : this.blocks.at(-1)!);
  }

  // ---- in CSS: needs no measured width ----

  /** `left` of a moment. On a break, `period` says on which side of the gap. */
  left(t: number, period?: number): string {
    return this.calc((t - this.from) / this.total, this.block(t, period).off);
  }
  /** `width` of a stretch, with the gaps it crosses. */
  span(a: number, b: number): string {
    return this.calc((b - a) / this.total, b > a ? this.block(b, periodAt(b)).off - this.block(a).off : 0);
  }
  private calc(share: number, px: number): string {
    return this.gapPx ? `calc((100% - ${this.gapPx}px) * ${round(share)} + ${px}px)` : `${round(share * 100)}%`;
  }

  /** A stretch cut at the breaks; `left` and `width` are inside a box that is exactly the stretch. */
  partsIn(a: number, b: number): (StintPart & { left: string; width: string })[] {
    const first = this.block(a).off;
    const inside = b > a ? this.block(b, periodAt(b)).off - first : 0;
    const len = b - a || 1;
    return stintParts([a, b, 0]).map((p) => ({
      ...p,
      left: `calc((100% - ${inside}px) * ${round((p.a - a) / len)} + ${this.block(p.a, p.period).off - first}px)`,
      width: b > a ? `calc((100% - ${inside}px) * ${round((p.b - p.a) / len)})` : '100%',
    }));
  }

  // ---- in pixels ----

  /** Pixels per second. */
  get k(): number {
    return Math.max(0, this.width - this.gapPx) / this.total;
  }
  x(t: number, period?: number): number {
    return (t - this.from) * this.k + this.block(t, period).off;
  }
  /** Right end of a stretch: on a break, before the gap. */
  xEnd(t: number): number {
    return this.x(t, periodAt(t));
  }
  /** A stretch cut at the breaks, each piece in its own block. */
  pieces(a: number, b: number): (StintPart & { x: number; w: number })[] {
    return stintParts([a, b, 0]).map((p) => ({ ...p, x: this.x(p.a, p.period), w: (p.b - p.a) * this.k }));
  }
  /** The moment at a pixel; anywhere in a gap it is the break. */
  tAt(x: number): number {
    const b = this.blocks.findLast((q) => x >= (q.a - this.from) * this.k + q.off) ?? this.blocks[0]!;
    return Math.max(this.from, Math.min(b.b, this.from + (x - b.off) / this.k));
  }
  /**
   * Where a stretch's one label (`w` wide) starts: in the middle; for a stretch over a break, over the gap (the one
   * nearest its middle), and never outside the stretch.
   */
  labelX(a: number, b: number, w: number): { x: number; overGap: boolean } {
    const [x0, x1] = [this.x(a), this.xEnd(b)];
    const mid = (x0 + x1) / 2;
    const gaps = this.pieces(a, b).slice(1).map((p) => p.x - this.blocks.find((q) => q.period === p.period)!.before / 2);
    if (!gaps.length) return { x: mid - w / 2, overGap: false };
    const at = gaps.reduce((best, g) => (Math.abs(g - mid) < Math.abs(best - mid) ? g : best));
    return { x: Math.max(x0, Math.min(x1 - w, at - w / 2)), overGap: true };
  }
  /** Width of a period's block. */
  blockWidth(period: number): number {
    return periodLength(period) * this.k;
  }
}
