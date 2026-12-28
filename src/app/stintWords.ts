// RK-57 (private site): a bar's readout in three short lines (the clock, his shots, the rest), and the same numbers for a
// whole game (its Min) and for all games picked (the average line).

import { clockLabel } from '../domain/gameChart.ts';
import { oneDecimal } from '../domain/playerLine.ts';
import { pointsOf, type Line, type LineKey } from '../domain/stintLine.ts';
import { stintParts, stintSplitText } from '../domain/stints.ts';
import { formatDuration } from '../domain/time.ts';
import type { PlayerGame, Stint } from '../domain/types.ts';
import { andList, formatMin, signed } from './labels.ts';

/** The numbers "Settings" can switch off, in the order they stand in the readout. */
export const NUMBERS = [
  { key: 'fg', needs: ['fgm', 'fga'], setting: 'Shots made and tried (FG)', missing: 'shots' },
  { key: 'tp', needs: ['tpm', 'tpa'], setting: 'Threes made and tried (3P)', missing: 'threes' },
  { key: 'ft', needs: ['ftm', 'fta'], setting: 'Free throws made and tried (FT)', missing: 'free throws' },
  { key: 'ast', needs: ['ast'], setting: 'Assists (ast): his pass led to a basket', missing: 'assists' },
  { key: 'reb', needs: ['oreb', 'dreb'], setting: 'Rebounds (reb): he caught a missed shot', missing: 'rebounds' },
  { key: 'tov', needs: ['tov'], setting: 'Turnovers (TO): he lost the ball', missing: 'turnovers' },
] as const satisfies readonly { key: string; needs: readonly LineKey[]; setting: string; missing: string }[];
export type NumberKey = (typeof NUMBERS)[number]['key'];

/** "33%"; null when he tried none. */
export const percent = (made: number, tried: number) => (tried ? `${Math.round((100 * made) / tried)}%` : null);

const points = (n: number) => `${n} pt${n === 1 ? '' : 's'}`;

function numberText(key: NumberKey, n: Line): string {
  if (key === 'fg') return `${n.fgm}-${n.fga} FG${n.fga ? ` (${percent(n.fgm, n.fga)})` : ''}`;
  if (key === 'tp') return `${n.tpm}-${n.tpa} 3P`;
  if (key === 'ft') return `${n.ftm}-${n.fta} FT`;
  if (key === 'ast') return `${n.ast} ast`;
  if (key === 'reb') return `${n.oreb + n.dreb} reb`;
  return `${n.tov} TO`;
}

/**
 * The readout's second and third line. `line` = his numbers there: null = this game has none; a number missing in it does
 * not add up to the box score. Both are said, never shown as 0.
 */
function numberLines(pts: number | null, line: Partial<Line> | null, rest: string[], off: readonly NumberKey[]): string[] {
  const shown = NUMBERS.filter((x) => !off.includes(x.key));
  const has = (x: (typeof NUMBERS)[number]) => !!line && x.needs.every((k) => line[k] !== undefined);
  const texts = (keys: NumberKey[]) => shown.filter((x) => keys.includes(x.key) && has(x)).map((x) => numberText(x.key, line as Line));
  const gone = line ? shown.filter((x) => !has(x)).map((x) => x.missing) : ['shots', 'turnovers'];
  return [
    [...(pts === null ? [] : [points(pts)]), ...texts(['fg', 'tp', 'ft']), ...(gone.length ? [`${andList(gone)} not available for this game`] : [])],
    [...texts(['ast', 'reb', 'tov']), ...rest],
  ]
    .filter((l) => l.length)
    .map((l) => l.join(' · '));
}

/** "Q1 12:00 → 3:38 · 8:22 on the floor"; over a quarter break the clocks and every quarter's part, as before. */
function clockLine(s: Stint): string {
  const [from, to] = [clockLabel(s[0], true), clockLabel(s[1])];
  if (stintParts(s).length > 1) return `In ${from} → out ${to} · ${stintSplitText(s)}`;
  return `${from} → ${to.split(' ')[1]} · ${formatDuration(s[1] - s[0])} on the floor`;
}

function foulText(times: readonly number[] | undefined): string {
  if (!times?.length) return 'no fouls';
  return `${times.length} foul${times.length > 1 ? 's' : ''} (${times.map((t) => clockLabel(t)).join(', ')})`;
}

/** `pts` = the game file's points in it; many older files have none (`Game.stintPts`), then they are his made shots there. */
export function stintLines(s: Stint, pts: number | null, line: Partial<Line> | null, off: readonly NumberKey[] = []): string[] {
  return [clockLine(s), ...numberLines(pts ?? pointsOf(line), line, [foulText(s[3]), `+/- ${signed(s[2])}`], off)];
}

/** What a row's Min says: his whole game, from the box score. */
export function gameLines(p: PlayerGame, line: Line | null): string {
  const rest = [...(line ? [] : [`${p.ast} ast`, `${p.reb} reb`]), p.pf ? `${p.pf} foul${p.pf > 1 ? 's' : ''}` : 'no fouls', `+/- ${signed(p.pm)}`];
  return [`Whole game: ${formatMin(p.min)} on the floor`, ...numberLines(p.pts, line, rest, [])].join('\n');
}

/** The end of the average line: "FG 45% · 3P 38% · 2.1 TO", or for how many of his games the numbers are there. */
export function averageShots(t: { games: number; played: number; sum: Line }): string {
  if (t.games < t.played) return `shots and turnovers known for ${t.games} of ${t.played} games`;
  return [`FG ${percent(t.sum.fgm, t.sum.fga) ?? '—'}`, `3P ${percent(t.sum.tpm, t.sum.tpa) ?? '—'}`, `${oneDecimal(t.sum.tov / t.games)} TO`].join(' · ');
}
