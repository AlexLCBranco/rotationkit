// Shared timeline geometry: quarter/OT dividers and light ticks every 3 minutes.

import { useQuarterGaps } from '../app/phone.ts';
import { axisTicks } from '../domain/gameChart.ts';
import { QuarterScale } from '../domain/quarterScale.ts';
import { periodEnd, periodStart, REG_PERIODS } from '../domain/time.ts';

export const periodLabel = (p: number) => (p <= REG_PERIODS ? `Q${p}` : p === REG_PERIODS + 1 ? 'OT' : `${p - REG_PERIODS}OT`);

/** Labels row above a timeline of `periods` periods: each name as wide as its quarter's block (RK-72). */
export function AxisLabels({ periods, from = 0 }: { periods: number; from?: number }) {
  const scale = new QuarterScale(periods, useQuarterGaps(), from);
  return (
    <div className="axis-labels" aria-hidden>
      {scale.blocks.map((b) => (
        <span key={b.period} style={{ left: scale.left(b.a), width: scale.span(b.a, b.b) }}>
          {periodLabel(b.period)}
        </span>
      ))}
    </div>
  );
}

/** RK-53: the axis of a zoomed part: each quarter's name, and under it the clock left, 12:00 to 0:00. */
export function ZoomAxis({ periods, names = true }: { periods: number[]; names?: boolean }) {
  const { gap } = useQuarterGaps();
  return (
    <div data-testid="zoom-axis" aria-hidden>
      {names && <AxisLabels periods={periods.at(-1)!} from={periodStart(periods[0]!)} />}
      <div className="axis-clock" style={{ gap }}>
        {periods.map((p) => (
          <div key={p}>
            {['12:00', '9:00', '6:00', '3:00', '0:00'].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** RK-72: the background of a chart row: one block per quarter and overtime, with a light line every 3 minutes. */
export function QuarterBands({ scale, top, height }: { scale: QuarterScale; top: number; height: number }) {
  return (
    <>
      {scale.blocks.map((b) => (
        <i key={b.period} className="gc-band" style={{ left: scale.x(b.a), width: scale.blockWidth(b.period), top, height }} data-testid="quarter-block" data-period={b.period} />
      ))}
      {axisTicks(scale.periods)
        .filter((t) => t.t !== periodStart(t.period))
        .map((t) => (
          <i key={t.t} className="gc-grid" style={{ left: scale.x(t.t), top, height }} />
        ))}
    </>
  );
}

/** The quarters' names over those blocks and, with `clocks`, the time left at each line. */
export function QuarterNames({ scale, clocks = true }: { scale: QuarterScale; clocks?: boolean }) {
  return (
    <>
      {scale.blocks.map((b) => (
        <span key={b.period} className="gc-qname" style={{ left: scale.x(b.a), width: scale.blockWidth(b.period) }}>
          {periodLabel(b.period)}
        </span>
      ))}
      {clocks &&
        axisTicks(scale.periods).map((t) => (
          <span key={t.t} className="gc-clock" style={{ left: scale.x(t.t) }}>
            {t.label}
          </span>
        ))}
    </>
  );
}

/** SVG grid lines in a viewBox of width `total` seconds and height h. */
export function Grid({ periods, h }: { periods: number; h: number }) {
  const lines = [];
  for (let p = 1; p <= periods; p++) {
    const s = periodStart(p);
    for (let t = s + 180; t < periodEnd(p); t += 180) lines.push(<line key={`t${t}`} x1={t} x2={t} y1={0} y2={h} className="tick" />);
    if (p > 1) lines.push(<line key={`p${p}`} x1={s} x2={s} y1={0} y2={h} className="divider" />);
  }
  return <>{lines}</>;
}
