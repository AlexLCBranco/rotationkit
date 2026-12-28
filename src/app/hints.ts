// RK-56 (private site): what the hint box says while the mouse points at something. In short lines: what the thing is (its
// `title`), then, always last, what a click does ("Click: open this game's rotation chart"). Pure: it only reads the
// elements, so the tests ask the same rule. Drawn by components/Hints.tsx.
//   data-click     what a click does, in words. Links, sort heads, chips, folds and `title`s like "Show the list" need
//                  none: their words are made here.
//   data-own-pop   this has a pop-up of its own that says it all (a bar's details): no hint box over it.

import { nameOf } from './data.ts';
import { IN_KIT } from './kit.ts';
import { q4RestName } from './patternNames.ts';
import { parse } from './route.ts';
import { IS_PRIVATE } from './site.ts';
import { teamName } from './teams.ts';
import { longDate } from './labels.ts';

export const HINTS: boolean = IS_PRIVATE && !IN_KIT;

/** Put on what shows its words in a pop-up of its own. */
export const OWN_POP: { 'data-own-pop'?: '' } = HINTS ? { 'data-own-pop': '' } : {};

export const OPEN_CHART = "open this game's rotation chart";

/** The outside sites the pages link to. */
const SITES: Record<string, string> = {
  'hoopsjunkie.io': 'open the box score on Hoops Junkie in a new tab',
  'gauntlet-home.vercel.app': 'open this game on calendarkit in a new tab',
  'tally.so': 'open a short form on Tally in a new tab',
};

/** Where a link goes. `name` = a player's full name, if known; `text` = the link's own words. */
export function linkClick(href: string, name?: string, text = ''): string {
  if (/^https?:/.test(href)) {
    const host = new URL(href).hostname.replace(/^www\./, '');
    return SITES[host] ?? `open ${host} in a new tab`;
  }
  if (/^#(?!\/)/.test(href)) return `go down to “${text}”`;
  const r = parse(href);
  switch (r.view) {
    case 'game':
      return `open ${r.game === 'latest' ? `${r.team ? `the newest ${teamName(r.team)}` : 'the newest'} game` : 'this game'}'s ${r.tab === 'q4' ? '4th quarter' : 'rotation chart'}`;
    case 'player':
    case 'playerName':
      return `go to ${name ? `${name}'s` : "this player's"} page`;
    case 'team':
      return r.vs && r.team ? `see ${teamName(r.team)} next to ${teamName(r.vs)}` : r.team ? `go to the ${teamName(r.team)} page` : 'go to Averages';
    case 'day':
      return r.day.date ? `see all games of ${longDate(r.day.date)}` : 'go to Home';
    case 'leaders':
      return 'go to Leaders';
    case 'fullq4':
      return 'go to Full Q4';
    case 'q4rest':
      return r.q4rest.pick ? 'see these games' : `go to “${q4RestName()}”`;
    case 'help':
      return r.section ? 'read the answer in “How to read this”' : 'open “How to read this”';
  }
}

const SORT_WORDS: Record<string, string> = { MIN: 'minutes', PTS: 'points', PF: 'fouls', Player: 'name' };
export const sortClick = (head: string) => `sort by ${SORT_WORDS[head] ?? head}`;

/** A `title`'s sentences that say what a click does ("Show the game list"); the others say what the thing is. */
const DOES = /^(Click|Open|Show|Hide|Copy|Pick|Put|Back to|Forward to|Sort by)\b/;
export function splitTitle(title: string): { what: string; does: string | null } {
  const lines = title.trim().replace(/ — open the game$/, '').split('\n').map((l) => l.split(/(?<=[.!?])\s+/));
  const does = lines.flat().find((s) => DOES.test(s)) ?? null;
  const what = lines.map((l) => l.filter((s) => !DOES.test(s)).join(' ')).filter(Boolean).join('\n');
  const verb = does?.replace(/^Click to /, '').replace(/\.$/, '');
  return { what, does: verb ? verb.charAt(0).toLowerCase() + verb.slice(1) : null };
}

export const CLICKABLE = 'a[href], button, summary, [role=button], [role=link], [data-click]';
/** The title an element has, also while Hints.tsx holds it (so the browser does not show it as well). */
const TITLED = '[title], [data-held]';
const titleOf = (e: Element | null) => (e?.getAttribute('title') ?? e?.getAttribute('data-held') ?? '').trim();
const textOf = (e: Element) => (e.getAttribute('data-text') ?? e.textContent ?? '').replace(/\s+/g, ' ').trim();
const is = (e: Element, a: string, v = 'true') => e.getAttribute(a) === v;

/** What a click on this does; null = nothing. */
export function clickOf(e: Element): string | null {
  if ((e as HTMLButtonElement).disabled) return null;
  const own = e.getAttribute('data-click');
  if (own !== null) return own || null;
  const href = e.getAttribute('href');
  if (href !== null) {
    const id = Number(e.getAttribute('data-player')) || Number(/^\/player\/[A-Z]+\/(\d+)/.exec(href)?.[1]);
    return linkClick(href, (id && nameOf(id)) || textOf(e) || undefined, textOf(e));
  }
  if (e.tagName === 'SUMMARY') return (e.parentElement as HTMLDetailsElement).open ? 'fold this part away' : 'open this part';
  // one of a group: the picked one does nothing
  if (e.hasAttribute('aria-pressed') || /^(tab|radio)$/.test(e.getAttribute('role') ?? ''))
    return is(e, 'aria-pressed') || is(e, 'aria-selected') || is(e, 'aria-checked') ? null : `pick “${textOf(e)}”`;
  const th = e.closest('th.sortable');
  if (th) return !th.hasAttribute('aria-sort') || is(th, 'aria-sort', 'none') ? sortClick(textOf(e)) : null;
  return splitTitle(titleOf(e)).does;
}

export interface Hint {
  /** The element a click belongs to. */
  by: Element | null;
  what: string;
  click: string | null;
}
/** The hint for the element under the pointer; null = none. */
export function hintOf(t: Element): Hint | null {
  if (t.closest('[data-own-pop]')) return null;
  const by = t.closest(CLICKABLE);
  const click = by && clickOf(by);
  let titled = t.closest(TITLED);
  // a row's own words are not said over a name or a link inside it
  if (titled && by && titled !== by && titled.contains(by) && titled.matches(CLICKABLE)) titled = null;
  let what = titled ? titleOf(titled) : '';
  if (titled && click && titled.matches(CLICKABLE)) what = splitTitle(what).what;
  // nothing it already says itself, on the page or in the click's line
  const bare = (s: string) => s.replace(/\s+/g, '').toLowerCase();
  if (titled && [titled.textContent ?? '', click ?? ''].some((s) => bare(s).includes(bare(what)))) what = '';
  return what || click ? { by, what, click } : null;
}

export const clickLine = (click: string) => `Click: ${click}`;
export const hintText = (h: Hint) => [h.what, h.click && clickLine(h.click)].filter(Boolean).join('\n');

/** A click made with a mouse (a tap and a key press are not). */
export const byMouse = (e: { nativeEvent: Event }) => e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType === 'mouse';
