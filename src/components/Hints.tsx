// RK-56 (private site): the one hint box. A moment after the mouse rests on something it says what that is and what a
// click does (words: app/hints.ts), next to the pointer and never under it. One set of listeners for the whole page;
// it moves nothing. Touch keeps TapTips.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { clickLine, hintOf, hintText, type Hint } from '../app/hints.ts';

/** How long the pointer rests before the box shows. */
export const HINT_MS = 330;
const GAP = { x: 12, y: 18 };

export function Hints() {
  const [tip, setTip] = useState<{ h: Hint; x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The titles under the pointer are taken off meanwhile, or the browser would show them too.
    let held: [Element, string][] = [];
    let now: { el: Element; key: string; quiet?: boolean } | null = null;
    let at = { x: 0, y: 0 };
    let timer: ReturnType<typeof setTimeout> | undefined;
    let shown = false;
    const hide = () => {
      clearTimeout(timer);
      timer = undefined;
      if (shown) setTip(null);
      shown = false;
    };
    const giveBack = () => {
      for (const [el, text] of held) {
        el.removeAttribute('data-held');
        if (!el.hasAttribute('title')) el.setAttribute('title', text);
      }
      held = [];
    };
    const hold = (t: Element) => {
      for (let el = t.closest('[title]'); el; el = el.parentElement?.closest('[title]') ?? null) {
        const text = el.getAttribute('title')!;
        held.push([el, text]);
        el.setAttribute('data-held', text);
        el.removeAttribute('title');
      }
    };
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = undefined;
        const h = now?.el.isConnected ? hintOf(now.el) : null;
        if (!h) return;
        shown = true;
        setTip({ h, ...at });
      }, HINT_MS);
    };
    const leave = () => {
      hide();
      giveBack();
      now = null;
    };
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const t = e.target as Element;
      at = { x: e.clientX, y: e.clientY };
      giveBack();
      hold(t);
      const h = hintOf(t);
      const key = h ? hintText(h) : '';
      // still on the same thing (a word inside a button)
      if (h && now?.key === key && (h.by ?? t).contains(now.el)) return void (now.el = t);
      hide();
      now = h ? { el: t, key } : null;
      if (h) wait();
    };
    const onMove = (e: PointerEvent) => {
      if (timer === undefined) return;
      at = { x: e.clientX, y: e.clientY };
      wait();
    };
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget) leave(); // out of the window
    };
    document.documentElement.classList.add('hints');
    const opts = { passive: true, capture: true } as const;
    document.addEventListener('pointerover', onOver, opts);
    document.addEventListener('pointermove', onMove, opts);
    document.addEventListener('pointerout', onOut, opts);
    // a click, a key or another page puts it away until the pointer is on something else
    const stop = () => {
      hide();
      if (now) now.quiet = true;
    };
    const onScroll = () => {
      hide();
      if (now && !now.quiet) wait();
    };
    const closers = ['pointerdown', 'keydown', 'popstate', 'rk:navigate', 'blur'] as const;
    for (const c of closers) window.addEventListener(c, stop, true);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      leave();
      document.documentElement.classList.remove('hints');
      document.removeEventListener('pointerover', onOver, opts);
      document.removeEventListener('pointermove', onMove, opts);
      document.removeEventListener('pointerout', onOut, opts);
      for (const c of closers) window.removeEventListener(c, stop, true);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, []);
  useLayoutEffect(() => {
    const b = box.current;
    if (!b || !tip) return;
    const { clientWidth: vw, clientHeight: vh } = document.documentElement;
    b.style.left = `${Math.max(8, Math.min(tip.x + GAP.x, vw - b.offsetWidth - 8))}px`;
    const below = tip.y + GAP.y;
    b.style.top = `${below + b.offsetHeight <= vh - 8 ? below : Math.max(4, tip.y - b.offsetHeight - 10)}px`;
  }, [tip]);
  if (!tip) return null;
  return createPortal(
    <div ref={box} className="hint-box" role="tooltip" data-testid="hint" data-capture-exclude="true">
      {tip.h.what}
      {tip.h.click && <ClickLine does={tip.h.click} />}
    </div>,
    document.body,
  );
}

/** The last line of the hint box, and of every pop-up that takes its place. */
export const ClickLine = ({ does }: { does: string }) => (
  <div className="hint-click" data-testid="hint-click">
    {clickLine(does)}
  </div>
);
