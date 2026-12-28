// RK-59: "See him without them": who the button picks among the team-mates who missed the last game.

import { expect, it } from 'vitest';
import { missedLastGame, sharedFloor } from '../src/domain/nextGame.ts';
import type { NotPlayed } from '../src/domain/sideColumn.ts';
import type { Game } from '../src/domain/types.ts';
import { loadSeason, WHOLE_DATA_TIMEOUT } from './data.ts';

const S = '2026-27';
const player = (id: number, stints: [number, number][]) => ({ id, name: `P${id}`, team: 'MIA', played: stints.length > 0, stints: stints.map(([a, b]) => [a, b, 0]) });
const game = (n: number, players: unknown[], home = 'MIA') => ({ id: `002260000${n}`, date: `2026-11-0${n}`, home: { tri: home }, away: { tri: 'BOS' }, periods: 4, players }) as unknown as Game;
const out = (...ids: number[]): NotPlayed[] => ids.map((id) => ({ id, name: `P${id}`, tag: 'DNP' }));

it('only those he was on the floor with; one who only ever came in while he sat, one who never played, and himself are not picked', () => {
  const games = [
    game(1, [player(1, [[0, 700]]), player(2, [[600, 900]]), player(3, [[700, 900]]), player(4, [])]),
    game(2, [player(1, [[0, 700]]), player(3, [[800, 900]])]),
  ];
  const r = sharedFloor(out(1, 2, 3, 4), games, 'MIA', S, 1);
  expect(r.picked.map((p) => p.id)).toEqual([2]);
  expect(r.never.map((p) => p.id)).toEqual([3, 4]);
  // another season's games together do not count
  expect(sharedFloor(out(2), games, 'MIA', '2025-26', 1).picked).toEqual([]);
});

it('real games: everyone who missed the last one is picked or named as left out', () => {
  const games = loadSeason(S);
  let picked = 0;
  for (const team of ['MIA', 'BOS', 'LAL', 'OKC']) {
    const last = missedLastGame(games, team, S)!;
    const him = last.game.players.find((p) => p.team === team && p.played)!;
    const r = sharedFloor(last.out, games, team, S, him.id);
    expect([...r.picked, ...r.never].map((p) => p.id).sort()).toEqual(last.out.map((p) => p.id).sort());
    picked += r.picked.length;
  }
  expect(picked).toBeGreaterThan(0);
}, WHOLE_DATA_TIMEOUT);
