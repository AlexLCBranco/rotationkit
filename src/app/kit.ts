// RK-48: the whiteboard's widget kit ("rotakit", src/rotakit/kit.tsx) draws with the site's own components, on a page
// that is not this site. Everything that must differ there asks this file and nothing else.
//   IN_KIT is fixed text at build time, like IS_PRIVATE: true only in the kit's own build (scripts/build-rotakit.ts).

import type { SyntheticEvent } from 'react';
import { SITE_URL } from './site.ts';

declare const __ROTAKIT__: boolean | undefined;
export const IN_KIT: boolean = typeof __ROTAKIT__ === 'undefined' ? false : __ROTAKIT__;

/** The site a kit file came from. The whiteboard may run a copy it kept (a blob: address): then the real site. */
export const originOf = (url: string): string => (/^https?:/.test(url) ? new URL(url).origin : SITE_URL);

/** In front of every address of this site (pages and data): nothing on the site itself, the whole origin in the kit. */
export const BASE: string = IN_KIT ? originOf(import.meta.url) : '';

/** Links to this site's pages: same tab on the site, a new tab from the whiteboard. */
export const PAGE_LINK: { target?: '_blank'; rel?: 'noopener' } = IN_KIT ? { target: '_blank', rel: 'noopener' } : {};

/** The class every kit rule is kept under, on each widget and on the layer its pop-ups are drawn in. */
export const ROTAKIT_ROOT = 'rotakit';

let layer: HTMLElement | null = null;
/** Where pop-ups are drawn: the page itself; in the kit one layer of its own, outside the whiteboard's scaled items. */
export function popRoot(): HTMLElement {
  if (!IN_KIT) return document.body;
  if (!layer?.isConnected) {
    layer = document.createElement('div');
    layer.className = `${ROTAKIT_ROOT} rotakit-pops`;
    layer.dataset.testid = 'rotakit-pops';
    document.body.appendChild(layer);
  }
  return layer;
}

/** A pop-up is part of its widget for React, so its presses would reach the whiteboard: they stop here. */
const own = (e: SyntheticEvent) => e.stopPropagation();
export const POP_EVENTS = IN_KIT ? { onPointerDown: own, onPointerUp: own, onClick: own, onDoubleClick: own } : {};

/** Inside a widget's root: its content, scaled to the box it is given (RK-49, src/rotakit/kit.tsx). */
export const ROTAKIT_IN = 'rotakit-in';

/** How large the widget holding `el` is drawn (the whiteboard scales widgets and zooms); 1 on the site. */
export function drawnScale(el: Element | null | undefined): number {
  const root = IN_KIT ? el?.closest<HTMLElement>(`.${ROTAKIT_IN}`) : null;
  return root?.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth : 1;
}

/** Pop-ups follow the widget's size down to half, then stay readable (the owner's rule for the whiteboard, gauntlet GT-39). */
export const POP_SCALE_FLOOR = 0.5;

/** Draws a pop-up as large as the widget it belongs to; returns the size it takes on the screen. */
export function sizePop(pop: HTMLElement, from: Element | null | undefined): { width: number; height: number } {
  const s = Math.max(POP_SCALE_FLOOR, drawnScale(from));
  if (IN_KIT) Object.assign(pop.style, { transformOrigin: '0 0', transform: `scale(${s})` });
  return { width: pop.offsetWidth * s, height: pop.offsetHeight * s };
}
