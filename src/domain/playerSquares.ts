// RK-54 (private site): the player page's squares say why he missed a game, from the NBA's own reason codes (app/dnp.ts),
// never a guess: healthy but not used (coach's decision, or no reason given), or injured or away (every other reason).

import { dnpLabel, dnpText, type DnpLabel } from '../app/dnp.ts';
import { formatMin, shortDate } from '../app/labels.ts';
import type { GameMark } from './missedGames.ts';

export type SquareLook = 'played' | 'unused' | 'away' | 'not-with-team';

/** The legend's words, in order. */
export const SQUARE_WORDS: [SquareLook, string][] = [
  ['played', 'played'],
  ['unused', 'healthy, not used'],
  ['away', 'injured or away'],
];

export interface Square {
  id: string;
  look: SquareLook;
  /** Hover text: the game and what happened. */
  text: string;
}

/** The box score's or the inactive list's reason for a game he missed; null when he is on neither list. */
function missedLabel(m: GameMark, player: number, team: string): DnpLabel | null {
  const p = m.game.players.find((x) => x.id === player && x.team === team);
  if (p) return dnpLabel(p.reason, p.reasonDetail);
  const i = m.game.inactive?.find((x) => x.id === player && x.team === team);
  return i ? dnpLabel(i.reason, i.reasonDetail, true) : null;
}

export function playerSquare(m: GameMark, player: number, team: string): Square {
  const head = `${shortDate(m.game.date)} ${m.home ? 'vs' : '@'} ${m.opp} · `;
  const id = m.game.id;
  if (m.status === 'played') return { id, look: 'played', text: `${head}played ${formatMin(m.seconds)}` };
  if (m.status === 'not-with-team') return { id, look: 'not-with-team', text: `${head}not with the team then` };
  const l = missedLabel(m, player, team);
  const look = l && (l.kind === 'injury' || l.kind === 'other') ? 'away' : 'unused';
  return { id, look, text: `${head}${l ? dnpText(l) : 'Did not play'}${l && l.kind !== 'plain' ? '' : ' (no reason given)'}` };
}
