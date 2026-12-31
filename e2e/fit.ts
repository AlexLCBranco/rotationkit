// What does not fit in a page at the window's size (RK-71; the rules are docs/NARROW.md, the checker is calendarkit's
// CK-201), read from the boxes on screen: a page wider than the window, text cut or pushed out of its box, text over
// other text, a box or a control past the window's side, a header taller than its two lines or with two of its controls
// on each other. Each problem is one line; none = the page fits.
import type { Page } from '@playwright/test';

/** `scrolls`: the boxes that may scroll sideways inside themselves. */
export const misfits = (page: Page, scrolls = '.gc-box') =>
  page.evaluate((scrolls) => {
    const out = new Set<string>();
    const W = document.documentElement.clientWidth;
    const SLACK = 2;
    const cls = (el: Element) => (el.getAttribute('class') ?? '').split(' ').slice(0, 2).join('.');
    const name = (el: Element) => `${el.tagName.toLowerCase()}.${cls(el)} "${(el.textContent ?? '').trim().slice(0, 40)}" in .${el.parentElement ? cls(el.parentElement) : ''}`;
    const wide = document.scrollingElement!.scrollWidth - W;
    if (wide > 1) out.add(`the page scrolls sideways by ${wide}px`);

    const hidden = (el: Element) => !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || !!el.closest('svg, [hidden], option, style');
    // the part of an element its scrolling and clipping parents let through; `free` = it can be scrolled into view
    const clip = (el: Element) => {
      const c = { l: -1e9, t: -1e9, r: 1e9, b: 1e9, free: false };
      for (let p: Element | null = el; p && p !== document.documentElement; p = p.parentElement) {
        const s = getComputedStyle(p);
        const r = p.getBoundingClientRect();
        if (s.overflowX !== 'visible') {
          Object.assign(c, { l: Math.max(c.l, r.left), r: Math.min(c.r, r.right) });
          if (p.matches(scrolls)) c.free = true;
        }
        if (s.overflowY !== 'visible') Object.assign(c, { t: Math.max(c.t, r.top), b: Math.min(c.b, r.bottom) });
        if (s.position === 'fixed') break;
      }
      return c;
    };
    // what lies over the page by design: the pinned header, a sticky band or bar, an open panel
    const layer = (el: Element) => {
      for (let p: Element | null = el; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.position === 'sticky' || s.position === 'fixed' || (s.position === 'absolute' && Number(s.zIndex) >= 5)) return p;
      }
      return null;
    };
    // a word may only go on in the next line at a space or a dash ("Mit-chell" down a narrow column is no name)
    const broken = (n: Node) => {
      const words = n.textContent!.matchAll(/[^\s\-–·/]+/g);
      const r = document.createRange();
      for (const w of words) {
        if (w[0].length > 24) continue;
        r.setStart(n, w.index);
        r.setEnd(n, w.index + w[0].length);
        const [a, ...rest] = [...r.getClientRects()].filter((x) => x.width > 0);
        if (a && rest.some((x) => x.top > a.top + a.height / 2)) return true;
      }
      return false;
    };
    const texts: { el: Element; l: number; t: number; r: number; b: number; layer: Element | null }[] = [];
    const walk = document.createTreeWalker(document.getElementById('root')!, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement!;
      if (!n.textContent!.trim() || hidden(el)) continue;
      const c = clip(el);
      if (broken(n)) out.add(`a word broken over lines: ${name(el)}`);
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width < 1) continue;
        const box = { el, l: Math.max(r.left, c.l), t: Math.max(r.top, c.t), r: Math.min(r.right, c.r), b: Math.min(r.bottom, c.b), layer: layer(el) };
        if (box.r - box.l < 1 || box.b - box.t < 1) {
          if (!c.free && r.right > c.r && r.top < c.b && r.bottom > c.t) out.add(`pushed out of sight: ${name(el)}`);
          continue;
        }
        if (!c.free && (r.right > c.r + SLACK || r.left < c.l - SLACK)) out.add(`cut: ${name(el)}`);
        if (box.r > W + 1 || box.l < -1) out.add(`past the window's side: ${name(el)}`);
        // the letters are lower than their line
        const lead = (box.b - box.t) * 0.2;
        texts.push({ ...box, t: box.t + lead, b: box.b - lead });
      }
    }
    texts.sort((a, b) => a.t - b.t);
    texts.forEach((a, i) => {
      for (let j = i + 1; j < texts.length && texts[j]!.t < a.b; j++) {
        const b = texts[j]!;
        if (a.layer !== b.layer || a.el === b.el) continue;
        if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > SLACK && Math.min(a.b, b.b) - Math.max(a.t, b.t) > SLACK) out.add(`text over text: ${name(a.el)} and ${name(b.el)}`);
      }
    });
    for (const el of document.querySelectorAll('#root *')) {
      if (el.clientWidth && el.scrollWidth > el.clientWidth + SLACK && /auto|scroll/.test(getComputedStyle(el).overflowX) && !el.matches(scrolls) && !hidden(el)) out.add(`scrolls sideways by ${el.scrollWidth - el.clientWidth}: ${name(el)}`);
    }
    for (const el of document.querySelectorAll('#root :is(button, a, input, select)')) {
      const r = el.getBoundingClientRect();
      if (r.width && !hidden(el) && (r.right > W + 1 || r.left < -1) && !clip(el).free) out.add(`control out of reach: ${name(el)}`);
    }
    const header = document.querySelector('.rk-header')!;
    const height = header.getBoundingClientRect().height;
    if (height > 101) out.add(`the header is ${height}px high, more than two lines`);
    const controls = [...header.querySelectorAll('button, a')].filter((e) => !hidden(e)).map((e) => ({ e, r: e.getBoundingClientRect(), layer: layer(e) }));
    controls.forEach((a, i) => {
      for (const b of controls.slice(i + 1)) {
        if (a.layer !== b.layer || a.e.contains(b.e) || b.e.contains(a.e)) continue;
        if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1) out.add(`header controls on each other: ${name(a.e)} and ${name(b.e)}`);
      }
    });
    return [...out];
  }, scrolls);
