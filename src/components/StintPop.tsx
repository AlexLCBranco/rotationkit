// RK-54 (private site): a bar's details in a small pop-up right over it, only while it is pointed at (or after a tap,
// until a tap elsewhere). It never moves the rows.

import { ClickLine } from './Hints.tsx';
import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export function StintPop({ over, lines, click = null }: { over: Element; /** RK-57: one line each. */ lines: string[]; /** RK-56: what a click on the bar does. */ click?: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const b = box.current;
    if (!b) return;
    const r = over.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    b.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - b.offsetWidth / 2, vw - b.offsetWidth - 8))}px`;
    const above = r.top - b.offsetHeight - 6;
    b.style.top = `${above >= 4 ? above : r.bottom + 6}px`;
  });
  return createPortal(
    <div ref={box} className="stint-pop" role="status" data-testid="readout">
      {lines.map((l, i) => (
        <div key={i}>{l}</div>
      ))}
      {click && <ClickLine does={click} />}
    </div>,
    document.body,
  );
}
