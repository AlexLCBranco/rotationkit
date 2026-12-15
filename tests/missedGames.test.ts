// RK-21: squares (played / did not play / out / not with the team) and the "out last N" / "back N" name tag.

import { describe, expect, it } from 'vitest';
import { buildAppearances } from '../src/domain/availability.ts';
import { gameMarks, markTitle, missedTag } from '../src/domain/missedGames.ts';
import type { Game, PlayerGame } from '../src/domain/types.ts';

const pl = (id: number, team: string, played = true): PlayerGame => ({
  id, name: `P${id}`, team, starter: false, played, min: played ? 600 : 0, pts: 0, reb: 0, ast: 0, pf: 0, pm: 0, stints: played ? [[0, 600, 0]] : [],
});
const team = (tri: string) => ({ id: 0, tri, name: tri, city: tri, score: 0 });
let n = 0;
const game = (date: string, opp: string, players: PlayerGame[], inactive: Game['inactive'] = []): Game => ({
  id: `00226${String(++n).padStart(5, '0')}`, date, home: team('AAA'), away: team(opp), periods: 4, players, inactive, margin: [[0, 0]], score: [[0, 0, 0]], orphanFouls: [],
});
const out = (id: number) => ({ id, name: `P${id}`, team: 'AAA' });

/** Six AAA games, oldest first; `who(i)` says what player 7 did in game i. */
function season(who: (i: number) => 'played' | 'dnp' | 'out' | 'none'): Game[] {
  return Array.from({ length: 6 }, (_, i) => {
    const w = who(i);
    const players = [pl(1, 'AAA'), pl(2, 'BBB'), ...(w === 'played' ? [pl(7, 'AAA')] : w === 'dnp' ? [pl(7, 'AAA', false)] : [])];
    return game(`2026-11-${String(10 + i * 2).padStart(2, '0')}`, 'BBB', players, w === 'out' ? [out(7)] : []);
  });
}
const marksOf = (gs: Game[]) => gameMarks([...gs].reverse(), 'AAA', 7, buildAppearances(gs)).map((m) => m.status);
const tagOf = (gs: Game[]) => missedTag(gs, 'AAA', 7, buildAppearances(gs));

describe('game squares', () => {
  it('played all: every square filled, no tag', () => {
    const gs = season(() => 'played');
    expect(marksOf(gs)).toEqual(Array(6).fill('played'));
    expect(tagOf(gs)).toBeNull();
  });

  it('missed the middle two: crossed in the middle, newest first; back 2 games', () => {
    const gs = season((i) => (i === 2 || i === 3 ? 'out' : 'played'));
    expect(marksOf(gs)).toEqual(['played', 'played', 'out', 'out', 'played', 'played']);
    const t = tagOf(gs)!;
    expect(t).toMatchObject({ kind: 'back', n: 2, text: 'back 2 games' });
    expect(t.title).toContain('Nov 14, Nov 16');
  });

  it('missed the latest two: out last 2, naming the dates', () => {
    const gs = season((i) => (i >= 4 ? 'out' : 'played'));
    expect(marksOf(gs).slice(0, 2)).toEqual(['out', 'out']);
    const t = tagOf(gs)!;
    expect(t).toMatchObject({ kind: 'out', n: 2, text: 'out last 2' });
    expect(t.title).toContain('Nov 18, Nov 20');
  });

  it('in the box score but did not play: hollow square, "did not play last 1"', () => {
    const gs = season((i) => (i === 5 ? 'dnp' : 'played'));
    expect(marksOf(gs)[0]).toBe('dnp');
    expect(tagOf(gs)).toMatchObject({ kind: 'out', n: 1, text: 'did not play last 1' });
  });

  it('traded in mid-sample: games before he came are "not with the team", never "out", and no tag', () => {
    // No official list for these games (inactive null) → the appearance rule decides.
    const gs = season((i) => (i >= 3 ? 'played' : 'none')).map((g) => ({ ...g, inactive: null }));
    expect(marksOf(gs)).toEqual(['played', 'played', 'played', 'not-with-team', 'not-with-team', 'not-with-team']);
    expect(tagOf(gs)).toBeNull();
  });

  it('back after missing only one game, or after more than 3 games back: no tag', () => {
    expect(tagOf(season((i) => (i === 4 ? 'out' : 'played')))).toBeNull();
    expect(tagOf(season((i) => (i <= 1 ? 'out' : 'played')))).toBeNull();
  });

  it('hover text: date, opponent, what happened', () => {
    const gs = season((i) => (i === 5 ? 'out' : 'played'));
    const [newest, prev] = gameMarks([...gs].reverse(), 'AAA', 7, buildAppearances(gs));
    expect(markTitle(newest!)).toBe('Nov 20 vs BBB · out');
    expect(markTitle(prev!)).toBe('Nov 18 vs BBB · played 10:00');
  });
});
