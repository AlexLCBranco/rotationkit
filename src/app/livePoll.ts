// RK-68 (private site only): when a page asks for the game being played. Once a minute, only between the start and 4 hours
// after it, only while its tab is in view; never again once the game is over. After that it looks every 10 minutes whether
// the data job has the finished game. No browser things in here (the hook, live.ts, hands them in), so tests can run it.

import type { LiveAnswer } from '../domain/liveWords.ts';
import { PLAYED_AFTER_MS } from '../domain/notLoaded.ts';

export const ASK_MS = 60_000;
export const STORED_MS = 10 * 60_000;
/** After this many looks for the stored game the page stops looking (a reload starts again). */
export const STORED_LOOKS = 12;
/** A page opened this long before the start waits for it. */
export const WAIT_MS = 12 * 3_600_000;

export interface LiveState {
  /** The last good answer; null = none yet. */
  answer: LiveAnswer | null;
  /** When the answer was read from the NBA. */
  at: number;
  /** The last try got no answer. */
  failed: boolean;
  /** Our own data has the finished game now. */
  stored: boolean;
}
export const NOTHING: LiveState = { answer: null, at: 0, failed: false, stored: false };

export interface PollDeps {
  ask: () => Promise<{ answer: LiveAnswer; at: number }>;
  isStored: () => Promise<boolean>;
  now: () => number;
  visible: () => boolean;
  /** Runs `f` after `ms`; the answer cancels it. */
  after: (ms: number, f: () => void) => () => void;
  changed: (s: LiveState) => void;
}
export interface Memory {
  state: LiveState;
  lastAsk: number | null;
  looks: number;
}
export const newMemory = (): Memory => ({ state: NOTHING, lastAsk: null, looks: 0 });

/** Starts asking; `wake` = the tab came into view or went out of it. `m` outlives a page change, so a second page of the same game does not ask again within the minute. */
export function startPoll(tip: number, d: PollDeps, m: Memory = newMemory()): { wake: () => void; stop: () => void } {
  let cancel: (() => void) | null = null;
  let busy = false;
  let stopped = false;
  const set = (s: Partial<LiveState>) => {
    m.state = { ...m.state, ...s };
    if (!stopped) d.changed(m.state);
  };
  const next = () => {
    cancel?.();
    cancel = null;
    if (stopped || busy || m.state.stored || !d.visible()) return;
    const now = d.now();
    const final = m.state.answer?.state === 'final';
    if (final ? m.looks >= STORED_LOOKS : now > tip + PLAYED_AFTER_MS) {
      if (!final && m.state.answer && !m.state.failed) set({ failed: true });
      return;
    }
    const due = Math.max(tip, m.lastAsk === null ? 0 : m.lastAsk + (final ? STORED_MS : ASK_MS));
    if (due > now) cancel = d.after(due - now, next);
    else void run(final);
  };
  const run = async (final: boolean) => {
    busy = true;
    m.lastAsk = d.now();
    try {
      if (final) {
        m.looks++;
        if (await d.isStored()) set({ stored: true });
      } else set({ ...(await d.ask()), failed: false });
    } catch {
      if (!final) set({ failed: true });
    }
    busy = false;
    next();
  };
  next();
  return {
    wake: next,
    stop: () => {
      stopped = true;
      cancel?.();
    },
  };
}
