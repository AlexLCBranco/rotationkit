// RK-24: a chart's legend and hints. Desktop: one line under the chart (`LegendLine`). Phone: out of the page, behind a
// small "?" next to the chart's name or switch (`LegendQ`); a tap opens it, a tap outside closes it. Same words in both.

import { HINTS } from '../app/hints.ts';
import { ClickLine } from './Hints.tsx';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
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
    <span className="legend-q-wrap" ref={box} data-capture-exclude="true">
      <button type="button" className="help-q legend-q" aria-expanded={open} aria-label={label} title={label} onClick={(e) => (e.stopPropagation(), setOpen(!open))} data-click={HINTS ? `${open ? 'close' : 'open'} this` : undefined} data-testid="legend-q">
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

/**
 * RK-26: a key behind one small "? <question>" link (the games list's tags, Home's marks). Desktop: it opens on hover
 * or focus and stays while the pointer is on it; phone: a tap opens it, a tap outside closes it. Drawn over the page
 * (the games list clips its own box), closed by scrolling.
 */
export function KeyQ({ question, testId, children }: { question: string; testId: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const phone = usePhone();
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const closer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const keep = () => clearTimeout(closer.current);
  const later = () => (keep(), (closer.current = setTimeout(() => setOpen(false), 180)));
  useTapOutside(open, () => [btn.current, pop.current], () => setOpen(false));
  useLayoutEffect(() => {
    const el = pop.current;
    const b = btn.current;
    if (!open || !el || !b) return;
    const r = b.getBoundingClientRect();
    el.style.left = `${Math.max(8, Math.min(r.left, document.documentElement.clientWidth - el.offsetWidth - 8))}px`;
    el.style.top = `${r.bottom + 4}px`;
  });
  useEffect(() => {
    if (!open) return;
    const close = () => (keep(), setOpen(false));
    window.addEventListener('scroll', close, true);
    window.addEventListener('rk:navigate', close);
    return () => (window.removeEventListener('scroll', close, true), window.removeEventListener('rk:navigate', close), keep());
  }, [open]);
  const hover = (e: React.PointerEvent) => e.pointerType === 'mouse';
  return (
    <>
      <button
        ref={btn}
        type="button"
        className="key-q"
        aria-expanded={open}
        onClick={(e) => (e.stopPropagation(), setOpen(!open))}
        onPointerEnter={(e) => hover(e) && (keep(), setOpen(true))}
        onPointerLeave={(e) => hover(e) && later()}
        {...(HINTS ? { 'data-click': 'close this', 'data-own-pop': '' } : {})}
        data-testid={`${testId}-q`}
      >
        <span className="help-q" aria-hidden="true">
          ?
        </span>{' '}
        {question}
      </button>
      {open &&
        createPortal(
          <div ref={pop} className="key-pop" role="dialog" aria-label={question} data-testid={testId} onPointerEnter={keep} onPointerLeave={(e) => hover(e) && later()} onClick={(e) => e.stopPropagation()}>
            {children}
            {HINTS && !phone && <ClickLine does="close this" />}
          </div>,
          document.body,
        )}
    </>
  );
}
