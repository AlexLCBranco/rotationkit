// RK-43: the player page's game table: rows and order for a fixed selection (Tristan da Silva, ORL, Nov 7–13, 2026),
// with a game he missed in the box score (Nov 11, injury) and one he was out without a reason (Nov 10, estimated).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { playerLogRows } from '../src/domain/playerLine.ts';
import type { GameMark } from '../src/domain/missedGames.ts';
import type { Game } from '../src/domain/types.ts';

const file = (id: string) => JSON.parse(readFileSync(join(import.meta.dirname, '..', 'data', '2026-27', 'games', `${id}.json`), 'utf8')) as Game;
const TDS = 1641783;
const mark = (id: string, status: GameMark['status'], seconds = 0, estimated = false): GameMark => {
  const g = file(id);
  const home = g.home.tri === 'ORL';
  return { game: g, status, opp: home ? g.away.tri : g.home.tri, home, seconds, estimated };
};
// newest first, as the page passes them
const marks = [mark('0022600035', 'played', 1870), mark('0022600224', 'dnp'), mark('0022600215', 'out', 0, true), mark('0022600193', 'played', 2338)];

describe('playerLogRows (RK-43)', () => {
  const rows = playerLogRows(marks, TDS, 'ORL');
  it('one row per game, newest first', () => {
    expect(rows.map((r) => [r.game.date, r.home ? 'vs' : '@', r.opp, r.won ? 'W' : 'L', r.kind])).toEqual([
      ['2026-11-13', 'vs', 'MIL', 'W', 'played'],
      ['2026-11-11', '@', 'UTA', 'W', 'missed'],
      ['2026-11-10', '@', 'SAC', 'W', 'missed'],
      ['2026-11-07', '@', 'GSW', 'L', 'played'],
    ]);
  });
  it('the box score line of the games he played', () => {
    expect(rows[0]).toMatchObject({ min: 1870, pts: 12, reb: 6, ast: 2 });
    expect(rows[3]).toMatchObject({ min: 2338, pts: 19, reb: 7, ast: 2 });
  });
  it('the reason of the games he missed: the box score’s, else the squares’ words', () => {
    expect(rows[1]).toMatchObject({ reason: 'OUT – injury/illness: Left Calf Strain' });
    expect(rows[2]).toMatchObject({ reason: 'Did not play · out (estimated)' });
  });
  it('not with the team', () => {
    expect(playerLogRows([mark('0022600215', 'not-with-team')], TDS, 'ORL')[0]).toMatchObject({ reason: 'Not with the team' });
  });
});
