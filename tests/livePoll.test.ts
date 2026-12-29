// RK-68: how often a page asks for the game being played, counted over a whole game on a clock of its own.

import { describe, expect, it } from 'vitest';
import { ASK_MS, newMemory, startPoll, STORED_LOOKS, type LiveState, type Memory } from '../src/app/livePoll.ts';
import type { LiveAnswer } from '../src/domain/liveWords.ts';

const TIP = Date.parse('2026-12-29T00:30:00Z');
const MIN = 60_000;
const live = { state: 'live', game: { soFar: 100 } } as unknown as LiveAnswer;
const final = { state: 'final', game: {} } as unknown as LiveAnswer;

/** A page opened at `from` (minutes after the start); the game is over after `over` minutes. */
function world({ from, over, stored = Infinity, fails = () => false, memory = newMemory() }: { from: number; over: number; stored?: number; fails?: (min: number) => boolean; memory?: Memory }) {
  let now = TIP + from * MIN;
  let timers: { at: number; f: () => void }[] = [];
  const w = { asks: 0, looks: 0, visible: true, state: null as LiveState | null, wake: () => {}, stop: () => {}, run: async (_min: number) => {} };
  const poll = startPoll(TIP, {
    ask: async () => {
      w.asks++;
      const min = (now - TIP) / MIN;
      if (fails(min)) throw new Error('no');
      return { answer: min >= over ? final : live, at: now };
    },
    isStored: async () => (w.looks++, (now - TIP) / MIN >= stored),
    now: () => now,
    visible: () => w.visible,
    after: (ms, f) => {
      const t = { at: now + ms, f };
      timers.push(t);
      return () => (timers = timers.filter((x) => x !== t));
    },
    changed: (s) => (w.state = s),
  }, memory);
  w.wake = poll.wake;
  w.stop = poll.stop;
  const settle = async () => {
    for (let i = 0; i < 8; i++) await Promise.resolve();
  };
  w.run = async (min) => {
    const end = now + min * MIN;
    await settle();
    for (;;) {
      const t = timers.sort((a, b) => a.at - b.at)[0];
      if (!t || t.at > end) break;
      timers.shift();
      now = Math.max(now, t.at);
      t.f();
      await settle();
    }
    now = end;
  };
  return w;
}

describe('one watched game', () => {
  it.each([
    ['a usual game (2 h 20)', 140, 141],
    ['two overtimes (3 h)', 180, 181],
    ['the longest it can ever ask (4 h)', 9999, 241],
  ])('%s: %i minutes → %i asks, then never again', async (_, over, asks) => {
    const w = world({ from: -30, over });
    await w.run(30 + 300);
    expect(w.asks).toBe(asks);
    expect(w.asks + w.looks).toBeLessThanOrEqual(500);
    console.log(`RK-68 requests, ${_}: ${w.asks} live + ${w.looks} looks for the stored game = ${w.asks + w.looks}`);
  });
  it('over: it looks for the stored game every 10 minutes and stops when it is there, or after 12 looks', async () => {
    const w = world({ from: 0, over: 140, stored: 175 });
    await w.run(600);
    expect(w.looks).toBe(4);
    expect(w.state!.stored).toBe(true);
    const never = world({ from: 0, over: 140 });
    await never.run(2000);
    expect(never.looks).toBe(STORED_LOOKS);
  });
});

describe('when it asks', () => {
  it('nothing before the start; at the start by itself', async () => {
    const w = world({ from: -10, over: 140 });
    await w.run(9.9);
    expect(w.asks).toBe(0);
    await w.run(0.2);
    expect(w.asks).toBe(1);
  });
  it('nothing in a tab out of view; back in view, at once, but never twice in a minute', async () => {
    const w = world({ from: 10, over: 140 });
    await w.run(0.5);
    expect(w.asks).toBe(1);
    w.visible = false;
    w.wake();
    await w.run(30);
    expect(w.asks).toBe(1);
    w.visible = true;
    w.wake();
    await w.run(0.1);
    expect(w.asks).toBe(2);
    for (let i = 0; i < 5; i++) {
      w.visible = false;
      w.wake();
      w.visible = true;
      w.wake();
    }
    await w.run(0.5);
    expect(w.asks).toBe(2);
  });
  it('another page of the same game within the minute does not ask again', async () => {
    const memory = newMemory();
    const a = world({ from: 10, over: 140, memory });
    await a.run(0.1);
    a.stop();
    const b = world({ from: 10.2, over: 140, memory });
    await b.run(0.5);
    expect([a.asks, b.asks]).toEqual([1, 0]);
    await b.run(ASK_MS / MIN);
    expect(b.asks).toBe(1);
  });
  it('no answer: the last good one stays, and it goes on by itself when the feed is back', async () => {
    const w = world({ from: 10, over: 140, fails: (m) => m > 12.5 && m < 15.5 });
    await w.run(4);
    expect(w.state).toMatchObject({ failed: true, answer: live });
    await w.run(3);
    expect(w.state).toMatchObject({ failed: false, answer: live });
  });
});
