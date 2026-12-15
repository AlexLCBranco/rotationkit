// RK-24: a chart's legend and hints. Desktop: one line under the chart (`LegendLine`). Phone: out of the page, behind a
// small "?" next to the chart's name or switch (`LegendQ`); a tap opens it, a tap outside closes it. Same words in both.

import { useRef, useState, type ReactNode } from 'react';
import { usePhone, useTapOutside } from '../app/phone.ts';

/** Desktop only: the legend as a line (wraps only in a narrow window, never cut). */
export function LegendLine({ testId, children }: { testId?: string; children: ReactNode }) {
  const phone = usePhone();
  if (phone) return null;
  return (
    <div className="legend-line" data-testid={testId}>
      {children}
    </div>
  );
}

/** Phone only: "?" that opens the legend in a small box. */
export function LegendQ({ testId, label, children }: { testId?: string; label: string; children: ReactNode }) {
  const phone = usePhone();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useTapOutside(open, () => [box.current], () => setOpen(false));
  if (!phone) return null;
  return (
    <span className="legend-q-wrap" ref={box}>
      <button type="button" className="help-q legend-q" aria-expanded={open} aria-label={label} title={label} onClick={(e) => (e.stopPropagation(), setOpen(!open))} data-testid="legend-q">
        ?
      </button>
      {open && (
        <div className="legend-pop" role="dialog" aria-label={label} data-testid={testId} onClick={(e) => e.stopPropagation()}>
          {children}
        </div>
      )}
    </span>
  );
}
