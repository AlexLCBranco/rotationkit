// Touch replaces hover (RK-4): on a touch / pen tap, an element's hover text (`title`) opens as a small pop-up next to
// it; the next tap outside closes it (shared rule: useTapOutside), as does scrolling. Mouse users keep the browser's
// own title tooltips. The game chart has its own readout (same open/close rule) and is left to it.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { POP_EVENTS, popRoot, sizePop } from '../app/kit.ts';
import { useTapOutside } from '../app/phone.ts';

const SKIP = 'input, select, textarea, option, .gc-content, .sq-row';
/** The small "?" (TipQ): it only says its words, also inside a label or a fold's name. */
const NOTE = '.help-q[role=note]';

/**
 * RK-48: `within` = only for what is inside this element (a widget on the whiteboard, whose page has its own rules) and,
 * with a mouse too, in place of the browser's own hover text, which could not follow the widget's size.
 */
export function TapTips({ within }: { within?: React.RefObject<HTMLElement | null> } = {}) {
  const [tip, setTip] = useState<{ text: string; el: Element } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useTapOutside(!!tip, () => [box.current, tip?.el], () => setTip(null));
  useEffect(() => {
    const onUp = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      const t = e.target as Element | null;
      if (!t?.closest || t.closest(SKIP) || (within && !within.current?.contains(t))) return;
      const el = t.closest('[title]');
      const text = el?.getAttribute('title')?.trim();
      // Buttons, links and labels act on tap; their hover text stays a desktop hint.
      if (!el || (!el.matches(NOTE) && el.closest('a, button, label, summary, [role=button], [role=separator]'))) return;
      if (text) setTip((cur) => (cur?.el === el ? null : { text, el }));
    };
    // RK-41: a link tagged data-longpress-tip shows its hover text on a long press (touch) instead of the phone's menu.
    const onMenu = (e: MouseEvent) => {
      if ((e as PointerEvent).pointerType === 'mouse') return;
      const el = (e.target as Element | null)?.closest?.('[data-longpress-tip]');
      const text = el?.getAttribute('title')?.trim();
      if (!el || !text || (within && !within.current?.contains(el))) return;
      e.preventDefault();
      setTip({ text, el });
    };
    // (the whiteboard's page may stop these before they reach the document)
    const on: Pick<Document, 'addEventListener' | 'removeEventListener'> = (within?.current as unknown as Document | null | undefined) ?? document;
    // (a click on it does not flip the switch or the fold it stands in)
    const onClick = (e: Event) => (e.target as Element | null)?.closest?.(NOTE) && e.preventDefault();
    on.addEventListener('pointerup', onUp);
    on.addEventListener('click', onClick);
    on.addEventListener('contextmenu', onMenu);
    return () => {
      on.removeEventListener('pointerup', onUp);
      on.removeEventListener('click', onClick);
      on.removeEventListener('contextmenu', onMenu);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const root = within?.current;
    if (!root) return;
    // The hovered element's title is taken off while its words are shown here (the browser would show them twice).
    let held: { el: Element; text: string } | null = null;
    const giveBack = () => {
      if (held && !held.el.hasAttribute('title')) held.el.setAttribute('title', held.text);
      held = null;
    };
    const leave = () => {
      giveBack();
      setTip(null);
    };
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const t = e.target as Element;
      if (t.closest('.gc-track')) return leave(); // the chart's own readout
      const near = t.closest('[title]');
      if (held?.el.contains(t) && !(near && held.el.contains(near))) return; // still on the same one
      giveBack();
      const el = t.closest('[title]');
      const text = el?.getAttribute('title')?.trim();
      if (!el || !text || !root.contains(el)) return setTip(null);
      held = { el, text };
      el.removeAttribute('title');
      setTip({ text, el });
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') leave();
    };
    root.addEventListener('pointerover', onOver);
    root.addEventListener('pointerleave', onLeave);
    return () => {
      giveBack();
      root.removeEventListener('pointerover', onOver);
      root.removeEventListener('pointerleave', onLeave);
    };
  }, [within]);
  useEffect(() => {
    if (!tip) return;
    const close = () => setTip(null);
    window.addEventListener('scroll', close, true);
    window.addEventListener('popstate', close);
    window.addEventListener('rk:navigate', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('popstate', close);
      window.removeEventListener('rk:navigate', close);
    };
  }, [tip]);
  useLayoutEffect(() => {
    const b = box.current;
    if (!b || !tip) return;
    const r = tip.el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const { width: w, height: h } = sizePop(b, tip.el);
    b.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - w - 8))}px`;
    const above = r.top - h - 6;
    b.style.top = `${above >= 4 ? above : r.bottom + 6}px`;
    b.style.visibility = 'visible';
  });
  if (!tip) return null;
  return createPortal(
    <div ref={box} className="tap-tip" {...POP_EVENTS} role="tooltip" data-testid="tap-tip" style={{ visibility: 'hidden' }}>
      {tip.text}
    </div>,
    popRoot(),
  );
}
