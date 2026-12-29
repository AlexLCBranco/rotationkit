// RK-68: the game so far, from a half-played play-by-play, is the finished game's own first part; when a page asks for
// it, and how often.

import { describe, expect, it } from 'vitest';
import { liveAnswer } from '../src/domain/live.ts';
import { agoWords, onCourtNow, onNow, soFarClock, type LiveAnswer } from '../src/domain/liveWords.ts';
import { blowoutIntervals } from '../src/domain/patterns.ts';
import { cursorInfo, lineupSegments, onCourtAt } from '../src/domain/gameChart.ts';
import { gameCopyTitle } from '../src/domain/copyTitle.ts';
import { q4Story } from '../src/domain/q4Story.ts';
import type { Game, ScheduleEntry } from '../src/domain/types.ts';
import { liveResponse } from '../scripts/lib/liveFeed.ts';
import { GET } from '../api/live.ts';
import { fixtureIds } from './fixtures.ts';
import { cutAt, upTo } from './liveCut.ts';

const at = (id: string, t: number) => {
  const { box, pbp, done } = cutAt(id, t);
  const a = liveAnswer(box, pbp) as LiveAnswer & { game: Game };
  expect(a.state).toBe('live');
  return { g: a.game, done };
};
const lengths = (g: Game) => Object.fromEntries(g.players.map((p) => [p.id, p.stints.filter(([s, e]) => e > s).map(([s, e]) => [s, e])] as const).filter(([, s]) => s.length));

describe('stints of a half-played game', () => {
  it.each(fixtureIds)('%s at halftime = the first half of the finished game, plus-minus, fouls and points too', (id) => {
    const { g, done } = at(id, 1440);
    expect(g.soFar).toBe(1440);
    expect(g.periods).toBe(4);
    for (const p of done.players) {
      const mine = g.players.find((x) => x.id === p.id)!;
      const half = p.stints.map((s, i) => ({ s, pts: p.ptsS?.[i] ?? 0 })).filter(({ s }) => s[0] < 1440);
      expect(mine.stints, p.name).toEqual(half.map((x) => x.s));
      expect(mine.stints.map((_, i) => mine.ptsS?.[i] ?? 0), p.name).toEqual(half.map((x) => x.pts));
      expect(mine.min).toBeCloseTo(half.reduce((x, { s }) => x + s[1] - s[0], 0), 1);
    }
  });
  it.each(fixtureIds)('%s at any clock: every stint so far, the five on the court drawn to that clock', (id) => {
    for (const t of [47, 300, 719, 1000, 1441, 1700, 1908, 2161, 2500, 2875]) {
      const { g, done } = at(id, t);
      expect(lengths(g), `${id} at ${t}`).toEqual(upTo(done, t));
      for (const team of [g.home.tri, g.away.tri]) {
        expect(onCourtAt(g, team, t).length, `${id} ${team} at ${t}`).toBe(5);
        expect(lineupSegments(g, team).at(-1)!.end).toBe(t);
      }
      expect(cursorInfo(g, 2880).t).toBe(t); // the line on the chart never goes past "now"
    }
  });
});

describe('a game being played', () => {
  it('no garbage time ahead of the clock', () => {
    const { g } = at('0022600092', 2300);
    const wide: Game = { ...g, margin: [[0, 0], [100, 30]] };
    expect(blowoutIntervals(wide)).toEqual([]);
    expect(blowoutIntervals({ ...wide, soFar: 2600 })).toEqual([[2520, 2600]]);
  });
  it('on the court now; nobody between quarters', () => {
    const { g } = at('0022600092', 1908);
    const on = g.players.filter((p) => onCourtNow(g, p));
    expect(on.length).toBe(10);
    const half = at('0022600092', 1440).g;
    expect(half.players.map((p) => onCourtNow(half, p)).every((x) => x === null)).toBe(true);
  });
  it('a copied picture and the 4th-quarter story never say it is over', () => {
    const { g } = at('0022600092', 2700);
    expect(gameCopyTitle(g)).toMatch(/being played, Q4 3:00$/);
    const story = q4Story(g, new Map());
    expect(story.some((s) => s.kind === 'end')).toBe(false);
  });
  it('before the first play it is "soon"; over = the finished game', () => {
    const { box, pbp, done } = cutAt('0022600092', 300);
    expect(liveAnswer({ game: { ...box.game, gameStatus: 1 } }, null)).toEqual({ state: 'soon' });
    expect(liveAnswer(box, null)).toEqual({ state: 'soon' });
    void pbp;
    const over = cutAt('0022600092', 2880 + 0);
    over.box.game.gameStatus = 3;
    const a = liveAnswer(over.box, over.pbp);
    expect(a.state).toBe('final');
    expect((a as { game: Game }).game.soFar).toBeUndefined();
    expect((a as { game: Game }).game.home).toMatchObject({ tri: done.home.tri });
  });
});

describe('the words', () => {
  it('clock and age', () => {
    expect(soFarClock(1908)).toBe('Q3 4:12');
    expect(soFarClock(0)).toBe('Q1 12:00');
    expect(soFarClock(1440)).toBe('end of Q2');
    expect(soFarClock(2880 + 100)).toBe('OT 3:20');
    expect(agoWords(20_400)).toBe('updated 20 s ago');
    expect(agoWords(125_000)).toBe('updated 2 min ago');
  });
  it('on now: from the start to 4 hours after it, not over, not in our data', () => {
    const e: ScheduleEntry = { id: '0022600458', date: '2026-12-28', home: 'TOR', away: 'NOP', status: 'scheduled', tip: '2026-12-29T00:30:00Z' };
    const tip = Date.parse(e.tip!);
    const none = new Set<string>();
    expect(onNow(e, none, tip - 1)).toBe(false);
    expect(onNow(e, none, tip)).toBe(true);
    expect(onNow(e, none, tip + 4 * 3_600_000)).toBe(true);
    expect(onNow(e, none, tip + 4 * 3_600_000 + 1)).toBe(false);
    expect(onNow(e, new Set([e.id]), tip + 1)).toBe(false);
    expect(onNow({ ...e, status: 'final' }, none, tip + 1)).toBe(false);
    expect(onNow({ ...e, id: '0012600001' }, none, tip + 1)).toBe(false);
    const { tip: _, ...noTip } = e;
    void _;
    expect(onNow(noTip, none, tip + 1)).toBe(false);
  });
});

describe('/api/live', () => {
  const { box, pbp } = cutAt('0022600092', 1908);
  const asked: string[] = [];
  const feed = (over: Record<string, () => Response> = {}) =>
    (async (u: string) => {
      asked.push(u);
      const k = u.includes('/boxscore/') ? 'box' : 'pbp';
      return over[k]?.() ?? Response.json(k === 'box' ? box : pbp);
    }) as unknown as typeof fetch;
  const req = (q = '?game=0022600092') => new Request(`https://x.test/api/live${q}`);

  it('the public site has no such thing, and asks the NBA nothing', async () => {
    asked.length = 0;
    for (const site of [undefined, '', 'public']) expect((await liveResponse(req(), site, feed())).status).toBe(404);
    expect(asked).toEqual([]);
    expect((await GET(req())).status).toBe(404); // (the tests have no VITE_SITE)
  });
  it('the private site: the game so far, from the two files the data job reads', async () => {
    asked.length = 0;
    const r = await liveResponse(req(), 'private', feed());
    expect(r.status).toBe(200);
    expect(r.headers.get('Cache-Control')).toContain('s-maxage=20');
    expect(((await r.json()) as { game: Game }).game.soFar).toBe(1908);
    expect(asked.map((u) => u.replace(/.*liveData/, ''))).toEqual(['/boxscore/boxscore_0022600092.json', '/playbyplay/playbyplay_0022600092.json']);
  });
  it('a wrong id asks nothing; a feed that does not answer = 502, never kept', async () => {
    asked.length = 0;
    for (const q of ['', '?game=1', '?game=0012600001', '?game=../x']) expect((await liveResponse(req(q), 'private', feed())).status).toBe(400);
    expect(asked).toEqual([]);
    const no = () => new Response('Access Denied', { status: 403 });
    for (const over of [{ box: no }, { pbp: no }] as Record<string, () => Response>[]) {
      const r = await liveResponse(req(), 'private', feed(over));
      expect(r.status).toBe(502);
      expect(r.headers.get('Cache-Control')).toBe('no-store');
    }
  });
});
