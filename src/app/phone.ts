// Phone layout (RK-4): one breakpoint for the whole app. Must match the `max-width: 767px` media queries in styles.css.

import { useEffect, useState } from 'react';
import { QUARTER_GAPS, type QuarterGaps } from '../domain/quarterScale.ts';
import { IN_KIT } from './kit.ts';

export const PHONE_MAX_PX = 767;
export const PHONE_QUERY = `(max-width: ${PHONE_MAX_PX}px)`;

// RK-48: a widget on the whiteboard always has the computer layout; the whiteboard makes it smaller or larger itself.
const matches = () => !IN_KIT && typeof matchMedia === 'function' && matchMedia(PHONE_QUERY).matches;

/** True below 768 px wide; follows window resizes and rotation. */
export function usePhone(): boolean {
  const [phone, setPhone] = useState(matches);
  useEffect(() => {
    const m = matchMedia(PHONE_QUERY);
    const on = () => setPhone(matches());
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return phone;
}

/** RK-72: the gaps between the quarters' blocks, and between the boxes and names over them. */
export const useQuarterGaps = (): QuarterGaps => QUARTER_GAPS[usePhone() ? 'phone' : 'desktop'];

/**
 * RK-71 (docs/NARROW.md): the steps between a phone and a big window. `half` = half of a big screen and smaller,
 * `slim` = half of a small screen. A phone under 600 px has its own layout, so both end there. A widget on the
 * whiteboard never asks the window (RK-48).
 */
export const HALF_MAX_PX = 1199;
export const SLIM_MAX_PX = 899;
const NARROW_MIN_PX = 600;

/** The window's width without its scroll bar; follows resizes. */
export function useWindowWidth(): number {
  const get = () => (typeof document === 'undefined' ? 1920 : document.documentElement.clientWidth);
  const [w, setW] = useState(get);
  useEffect(() => {
    const on = () => setW(get());
    on();
    addEventListener('resize', on);
    return () => removeEventListener('resize', on);
  }, []);
  return w;
}

function useUpTo(max: number): boolean {
  const query = `(min-width: ${NARROW_MIN_PX}px) and (max-width: ${max}px)`;
  const get = () => !IN_KIT && typeof matchMedia === 'function' && matchMedia(query).matches;
  const [on, setOn] = useState(get);
  useEffect(() => {
    const m = matchMedia(query);
    const change = () => setOn(get());
    change();
    m.addEventListener('change', change);
    return () => m.removeEventListener('change', change);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);
  return on;
}
export const useHalf = () => useUpTo(HALF_MAX_PX);
export const useSlim = () => useUpTo(SLIM_MAX_PX);

/** RK-32: a computer window at least this wide gets the extra columns (Full Q4 in two columns, Closers' game list). */
export const WIDE_MIN_PX = 1280;
export const WIDE_QUERY = `(min-width: ${WIDE_MIN_PX}px)`;

/** True at 1280 px wide and more; follows window resizes. */
export function useWide(): boolean {
  const get = () => typeof matchMedia === 'function' && matchMedia(WIDE_QUERY).matches;
  const [wide, setWide] = useState(get);
  useEffect(() => {
    const m = matchMedia(WIDE_QUERY);
    const on = () => setWide(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}

/**
 * Shared tap-tooltip rule (RK-4): a pop-up opened by a tap closes on the next tap outside the given elements.
 * Used by the global title tips (`TapTips`), the game chart readout and the 3-in-4 chip pop-up.
 */
export function useTapOutside(open: boolean, inside: () => (Element | null | undefined)[], close: () => void): void {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node | null;
      if (t && inside().some((el) => el?.contains(t))) return;
      close();
    };
    // Capture phase: runs before the tapped element's own handlers, so a tap elsewhere both closes and acts there.
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
}
