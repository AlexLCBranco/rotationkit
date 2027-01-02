// Stint bars on a game timeline (positioned HTML so text renders crisply), with foul markers,
// blowout shading and hover/tap callbacks. Duration labels appear only when they fit.

import { byMouse, HINTS, OPEN_CHART, OWN_POP } from '../app/hints.ts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatClock, periodAt, periodEnd, REG_PERIODS } from '../domain/time.ts';
import type { Stint } from '../domain/types.ts';
import { barLabel, closingPlace, lengthWords, mergeContinuousPts, outsideLabels, ptsText, unlabelled, stintSplitText } from '../domain/stints.ts';
import { clockRange } from '../domain/showPart.ts';
import { QuarterScale } from '../domain/quarterScale.ts';
import { useQuarterGaps } from '../app/phone.ts';
import { periodLabel } from './Axis.tsx';
import { signed } from '../app/labels.ts';

export const clockAt = (t: number, entering: boolean) => {
  const p = periodAt(entering ? t + 0.05 : t);
  return `${periodLabel(p)} ${formatClock(periodEnd(p) - t)}`;
};

/** Stint in words; `pts` = points in it (null = the game file has no points per stint). */
export function describeStint(s: Stint, pts: number | null = null): string {
  const fouls = s[3]?.length ? ` · foul${s[3].length > 1 ? 's' : ''} at ${s[3].map((t) => clockAt(t, false)).join(', ')}` : ' · no fouls';
  // Across a quarter break (RK-5): the total and each quarter's part, "18:54 — Q2 6:54, Q3 12:00".
  return `In ${clockAt(s[0], true)} → out ${clockAt(s[1], false)} · ${stintSplitText(s)} · +/- ${signed(s[2])}${ptsText(pts)}${fouls}`;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e!.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/**
 * Background of a timeline track (RK-72): one block per quarter and overtime of this game, ticks every 3 minutes in it.
 * `periods`: the game's own; the scale can be longer (another game in the list had overtime).
 */
export function TrackGrid({ periods, scale }: { periods: number; scale: QuarterScale }) {
  return (
    <>
      {scale.blocks
        .filter((b) => b.period <= periods)
        .map((b) => (
          <i key={b.period} className={`block${b.period > REG_PERIODS ? ' ot' : ''}`} style={{ left: scale.left(b.a), width: scale.span(b.a, b.b) }} data-testid="quarter-block" data-period={b.period} />
        ))}
      {scale.blocks
        .filter((b) => b.period <= periods)
        .flatMap((b) => Array.from({ length: Math.ceil((b.b - b.a) / 180) - 1 }, (_, i) => b.a + (i + 1) * 180))
        .map((t) => <i key={`t${t}`} className="tick" style={{ left: scale.left(t) }} />)}
    </>
  );
}

interface Props {
  stints: Stint[];
  /** Where the track ends (seconds since tip-off): the end of a quarter or overtime. */
  total: number;
  /** Quarters and overtimes of this game: each is a block. */
  periods: number;
  blowout?: [number, number][];
  labels?: boolean;
  /** Points per stint, parallel to `stints` (null = no data for this game). */
  pts?: number[] | null;
  /** Show points on the bars ("12:00 · 8p") where they fit. */
  barPoints?: boolean;
  onHover?: (s: Stint | null, pts: number | null, bar?: Element) => void;
  /** RK-54: the mouse (or the keyboard) left the bar. */
  onLeave?: () => void;
  active?: Stint | null;
  /** RK-45: 14 px labels, inside and outside the bars (the row's height comes from `.big-bars` in styles.css). */
  big?: boolean;
  /** RK-49 (the whiteboard's rows): 12 px text everywhere, and a stint's words come up over it (no readout line there). */
  board?: boolean;
  /** RK-53: only the part of the game from here on is drawn (the stints are that part's), up to `total`; each bar says its clock. */
  from?: number;
  /** RK-53: words after his last bar ("sat the rest · up 24"). */
  closing?: string | null;
  /** RK-69: other words for a bar that is no real stint (his usual stretch). */
  say?: (s: Stint) => string;
  /** RK-56: the bars stand in a row that opens the game. */
  opens?: boolean;
}

const LABEL_PX = 40;
/** The bars' label font (styles.css, `.bar`): measured, so a label is drawn only when it really fits inside its bar. */
const barFont = (px: number) => `700 ${px}px system-ui, sans-serif`;
let measureCtx: CanvasRenderingContext2D | null | undefined;
/** Width of a bar label plus padding (RK-30: measured with the bars' own font; a safe estimate when no canvas). */
const measure = (text: string, px: number) => {
  if (measureCtx === undefined) measureCtx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  if (!measureCtx) return (text.length * 7.5 * px) / 12 + 10;
  measureCtx.font = barFont(px);
  // the bars' digits are all equally wide (tabular-nums); a canvas measures the font's own "1", narrower in some fonts
  return Math.ceil(measureCtx.measureText(text.replace(/\d/g, '0')).width) + 10;
};
/** RK-38: a label outside a bar (the row's text, same font, 2 px each side) and the small type above a bar (10 px). */
const labelSizes = (px: number, small: number) => {
  const textPx = (text: string) => measure(text, px);
  return { textPx, outPx: (text: string) => textPx(text) - 6, smallPx: (text: string) => Math.ceil(((textPx(text) - 10) * small) / px) + 4 };
};
const NORMAL = labelSizes(12, 10);
/** RK-45: big bars have one text size everywhere, above the bars too. */
const BIG = labelSizes(14, 14);
/** RK-49: nothing under 12 px on the whiteboard. */
const BOARD = labelSizes(12, 12);

export function StintBars({ stints: raw, total, periods, blowout = [], labels = false, pts: rawPts = null, barPoints = false, onHover, onLeave, active, big = false, board = false, from = 0, closing = null, opens = false, say }: Props) {
  const { textPx, outPx, smallPx } = board ? BOARD : big ? BIG : NORMAL;
  const [ref, width] = useWidth<HTMLDivElement>();
  const { stints, pts } = useMemo(() => mergeContinuousPts(raw, rawPts), [raw, rawPts]);
  const gaps = useQuarterGaps();
  const scale = useMemo(() => new QuarterScale(periodAt(total), gaps, from, width), [total, gaps, from, width]);
  const words = from ? clockRange : lengthWords;
  // RK-72: a stint over a quarter's end is one button with a piece in each block and one label, over the gap.
  const shownPts = stints.map((_, i) => (barPoints && pts ? pts[i]! : null));
  const labs = stints.map((s, i) => barLabel(s, s[1] > s[0] && width > 0 ? scale.xEnd(s[1]) - scale.x(s[0]) : 0, shownPts[i]!, textPx, LABEL_PX, words));
  // RK-38: a bar with no room inside gets its time right of it, left of it, or just above it, never overlapping.
  const outside = labels && width > 0 ? outsideLabels(unlabelled(stints, labs, shownPts), stints, scale, outPx, smallPx, words) : [];
  const end = closing && width > 0 ? closingPlace(stints.length ? scale.xEnd(stints.at(-1)![1]) : 0, outside, outPx(closing), smallPx(closing), width) : null;
  const hasAbove = outside.some((o) => o.side === 'above') || end?.side === 'above';
  return (
    <div className={`track${hasAbove ? ' has-above' : ''}${big ? ' big' : ''}`} ref={ref}>
      <TrackGrid periods={periods} scale={scale} />
      {blowout.map(([a, b]) => (
        <i key={`b${a}`} className="blowout" style={{ left: scale.left(a), width: scale.span(a, b) }} title="Blowout time" />
      ))}
      {end && (
        <span className={`bar-out bar-closing ${end.side}`} style={{ left: end.x }} data-testid="closing-words">
          {closing}
        </span>
      )}
      {outside.map((o) => (
        <span key={`o${o.a}`} className={`bar-out ${o.side}`} style={{ left: o.x, width: o.w }} data-testid="pl-stint-out" data-side={o.side} data-start={o.a}>
          {o.text}
        </span>
      ))}
      {stints.map((s, i) => {
        const p = pts ? pts[i]! : null;
        const lab = labels ? labs[i]! : null;
        const parts = scale.partsIn(s[0], s[1]);
        const split = parts.length > 1;
        return (
          <button
            key={i}
            type="button"
            className={`bar${active && active[0] === s[0] && active[1] === s[1] ? ' active' : ''}${s[1] === s[0] ? ' zero' : ''}${split ? ' split' : ''}`}
            style={{ left: scale.left(s[0]), width: `max(3px, ${scale.span(s[0], s[1])})` }}
            onPointerEnter={(e) => onHover?.(s, p, e.currentTarget)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && onLeave?.()}
            onFocus={(e) => onHover?.(s, p, e.currentTarget)}
            onBlur={() => onLeave?.()}
            onClick={(e) => {
              // RK-56: with a mouse the details already show; the click opens the game, as anywhere on the row
              if (HINTS && opens && byMouse(e)) return;
              e.stopPropagation();
              onHover?.(s, p, e.currentTarget);
            }}
            aria-label={say ? say(s) : describeStint(s, p)}
            title={board ? describeStint(s, p) : undefined}
            {...(HINTS && opens ? { 'data-click': OPEN_CHART, ...(onHover ? { 'data-own-pop': '' } : {}) } : say ? OWN_POP : {})}
            data-testid="pl-stint"
            data-parts={parts.length}
            {...(p !== null ? { 'data-pts': p } : {})}
          >
            {split && parts.map((part) => <span key={part.a} className="bar-part" style={{ left: part.left, width: part.width }} data-testid="pl-stint-part" data-period={part.period} />)}
            {lab && (
              <span className={split ? 'bar-join' : 'bar-label'} style={split ? { left: scale.labelX(s[0], s[1], outPx(lab)).x - scale.x(s[0]), width: outPx(lab) } : undefined} data-testid="pl-stint-label">
                {lab}
              </span>
            )}
          </button>
        );
      })}
      {stints.flatMap((s) => (s[3] ?? []).map((t) => <i key={`f${t}`} className="foul" style={{ left: scale.left(t, periodAt(t)) }} title={`Foul ${clockAt(t, false)}`} />))}
    </div>
  );
}
