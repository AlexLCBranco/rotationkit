// RK-21: shared by e2e/missedgames.spec.ts and e2e/phone-missedgames.spec.ts. The player to test comes from the
// committed data, never a fixed name: a player who has missed all of his team's last 5 games has no row on Averages.

import { readFileSync } from 'node:fs';
import { CURRENT, index } from './helpers.ts';
import { TEAMS } from '../src/data/teams.ts';
import { buildAppearances } from '../src/domain/availability.ts';
import { gameMarks, missedTag } from '../src/domain/missedGames.ts';
import { DEFAULT_FILTERS, selectGames } from '../src/domain/patterns.ts';
import type { Game } from '../src/domain/types.ts';

/** A team's regular season games with its last 5, and any player's marks and tag from them. */
export function teamSample(team: string) {
  const games = index(CURRENT)
    .filter((e) => e.id.startsWith('002') && (e.home === team || e.away === team))
    .map((e) => JSON.parse(readFileSync(`data/${CURRENT}/games/${e.id}.json`, 'utf8')) as Game);
  const idx = buildAppearances(games);
  const last5 = selectGames(games, CURRENT, team, { ...DEFAULT_FILTERS, window: 5 });
  const sorted = [...games].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  return {
    team,
    last5,
    marks: (player: number) => gameMarks([...last5.games].reverse(), team, player, idx),
    tag: (player: number) => missedTag(sorted, team, player, idx),
  };
}

/** The first team (Memphis first) with a player who both played (2 or more) and was out in its last 5 games. */
export function missedCase() {
  for (const team of ['MEM', ...TEAMS.map((t) => t.tricode).filter((t) => t !== 'MEM')]) {
    const s = teamSample(team);
    for (const player of new Set(s.last5.games.flatMap((g) => g.players.filter((p) => p.team === team).map((p) => p.id)))) {
      const n = (status: string) => s.marks(player).filter((m) => m.status === status).length;
      if (n('played') >= 2 && n('out') >= 1) return { ...s, player };
    }
  }
  throw new Error("no player both played and was out in his team's last 5 games");
}
