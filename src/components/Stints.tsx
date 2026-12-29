// Stint bars on a game timeline (positioned HTML so text renders crisply), with foul markers,
// blowout shading and hover/tap callbacks. Duration labels appear only when they fit.

import { byMouse, HINTS, OPEN_CHART, OWN_POP } from '../app/hints.ts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatClock, periodAt, periodEnd, periodStart, REG_PERIODS } from '../domain/time.ts';
import type { Stint } from '../domain/types.ts';
import { barLabels, closingPlace, lengthWords, mergeContinuousPts, outsideLabels, ptsText, unlabelled, stintSplitText } from '../domain/stints.ts';
import { clockRange } from '../domain/showPart.ts';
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

/** Background of a timeline track: quarter/OT dividers, ticks every 3 minutes, OT tint. `from`: where the track starts. */
export function TrackGrid({ periods, total, from = 0 }: { periods: number; total: number; from?: number }) {
  const pct = (t: number) => `${((t - from) / (total - from)) * 100}%`;
  const out = [];
  for (let p = from ? periodAt(from + 0.05) : 1; p <= periods; p++) {
    const s = periodStart(p);
    for (let t = s + 180; t < periodEnd(p); t += 180) out.push(<i key={`t${t}`} className="tick" style={{ left: pct(t) }} />);
    if (s > from) out.push(<i key={`p${p}`} className="divider" style={{ left: pct(s) }} />);
  }
  if (periods > REG_PERIODS) out.push(<i key="ot" className="ot" style={{ left: pct(periodEnd(REG_PERIODS)), width: pct(total - periodEnd(REG_PERIODS)) }} />);
  return <>{out}</>;
}

interface Props {
  stints: Stint[];
  total: number;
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
  return Math.ceil(measureCtx.measureText(text).width) + 10;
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
  const pct = (t: number) => `${((t - from) / (total - from)) * 100}%`;
  const span = (sec: number) => `${(sec / (total - from)) * 100}%`;
  const k = total > from ? width / (total - from) : 0;
  const words = from ? clockRange : lengthWords;
  // RK-5: a stint across a quarter break stays one bar, cut by a notch at each break, each quarter's part in its
  // own shade with its own minutes; the total only when no part has room.
  const shownPts = stints.map((_, i) => (barPoints && pts ? pts[i]! : null));
  const labs = stints.map((s, i) => barLabels(s, k, shownPts[i]!, textPx, LABEL_PX, words));
  // RK-38: a bar (or a quarter's part of one) with no room inside gets its time right of it, left of it, or just
  // above it, never overlapping.
  const outside = labels && width > 0 ? outsideLabels(unlabelled(stints, labs, shownPts), stints, k, outPx, smallPx, width, from, words) : [];
  const end = closing && width > 0 ? closingPlace(((stints.at(-1)?.[1] ?? from) - from) * k, outside, outPx(closing), smallPx(closing), width) : null;
  const hasAbove = outside.some((o) => o.side === 'above') || end?.side === 'above';
  return (
    <div className={`track${hasAbove ? ' has-above' : ''}${big ? ' big' : ''}`} ref={ref}>
      {blowout.map(([a, b]) => (
        <i key={`b${a}`} className="blowout" style={{ left: pct(a), width: span(b - a) }} title="Blowout time" />
      ))}
      <TrackGrid periods={periods} total={total} from={from} />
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
        const lab = labs[i]!;
        const dur = s[1] - s[0] || 1;
        const rel = (t: number) => `${((t - s[0]) / dur) * 100}%`;
        const split = lab.parts.length > 1;
        return (
          <button
            key={i}
            type="button"
            className={`bar${active && active[0] === s[0] && active[1] === s[1] ? ' active' : ''}${s[1] === s[0] ? ' zero' : ''}${split ? ' split' : ''}`}
            style={{ left: pct(s[0]), width: `max(3px, ${span(s[1] - s[0])})` }}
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
            data-parts={lab.parts.length}
            {...(p !== null ? { 'data-pts': p } : {})}
          >
            {split &&
              lab.parts.map((part, j) => (
                <span key={j} className={`bar-part${j % 2 ? ' alt' : ''}`} style={{ left: rel(part.a), width: rel(s[0] + part.b - part.a) }} data-testid="pl-stint-part" data-period={part.period}>
                  {labels && part.text && !lab.total && <span className="bar-label" data-testid="pl-stint-label">{part.text}</span>}
                </span>
              ))}
            {split && lab.parts.slice(1).map((part) => <i key={`n${part.a}`} className="bar-notch" style={{ left: rel(part.a) }} data-testid="pl-stint-notch" />)}
            {labels && lab.total && (
              <span className={split ? 'bar-total' : 'bar-label'} data-testid="pl-stint-label">
                {lab.total}
              </span>
            )}
          </button>
        );
      })}
      {stints.flatMap((s) => (s[3] ?? []).map((t) => <i key={`f${t}`} className="foul" style={{ left: pct(t) }} title={`Foul ${clockAt(t, false)}`} />))}
    </div>
  );
}
