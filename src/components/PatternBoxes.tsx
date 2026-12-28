// RK-55 (private site): the First change boxes: per quarter what he really does in it, most common first, each line with
// its games ("Starts, rests 7:00 to 3:30, finishes · 3 games"). Rule: domain/quarterPatterns.ts.

import { HINTS } from '../app/hints.ts';
import type { Selection } from '../domain/patterns.ts';
import type { PatternNames } from '../domain/quarterPatterns.ts';
import { gamesCount, MIN_GAMES, otherGames, otherText, quarterBoxes, samePick, type PatternKind, type PickedPattern, type QuarterBox } from '../domain/quarterPatterns.ts';

/** Every player's four boxes over a selection. */
export const boxesOf = (sel: Selection, players: readonly { id: number }[], names?: PatternNames) => new Map(players.map((p) => [p.id, quarterBoxes(sel, p.id, names)]));

/** On the player page a click on a line lists only its games; a second click lists all again. */
export interface LinePicks {
  picked: PickedPattern | undefined;
  href: (p: PickedPattern | undefined) => string;
}

interface Line {
  kind: PatternKind;
  words: string;
  n: number;
  title?: string;
}
const linesOf = (b: QuarterBox): Line[] => {
  if (b.of < MIN_GAMES) return [];
  const other = otherGames(b).length;
  return [...b.lines.map((p) => ({ kind: p.kind, words: p.words, n: p.games.length, ...(p.plain ? { title: p.plain } : {}) })), ...(other ? [{ kind: 'other' as const, words: 'Other', n: other, title: otherText(b) }] : [])];
};

const Words = ({ line }: { line: Line }) => (
  <>
    {line.words} <span className="qp-n">· {gamesCount(line.n)}</span>
  </>
);

/** A box's lines, or "—". */
export function PatternLines({ box, picks }: { box: QuarterBox; picks?: LinePicks | undefined }) {
  const lines = linesOf(box);
  if (!lines.length) return <span className="muted">—</span>;
  return (
    <>
      {lines.map((l) => {
        const common = { className: 'qp-line', 'data-testid': 'pattern-line', 'data-kind': l.kind };
        if (!picks)
          return (
            <span {...common} key={l.kind} title={l.title}>
              <Words line={l} />
            </span>
          );
        const me = { period: box.period, kind: l.kind };
        const on = samePick(picks.picked, me);
        const does = on ? 'Show all games again' : `Show only ${l.n === 1 ? 'this game' : `these ${l.n} games`} in the list`;
        return (
          <a {...common} key={l.kind} href={picks.href(on ? undefined : me)} aria-current={on || undefined} data-click={HINTS ? on ? 'show all games again' : `show only ${l.n === 1 ? 'this game' : `these ${l.n} games`}` : undefined} title={l.title ? `${l.title}\n${does}` : does}>
            <Words line={l} />
          </a>
        );
      })}
    </>
  );
}

/** Four boxes side by side (the whiteboard's widget). */
export function PatternBoxes({ boxes }: { boxes: QuarterBox[] }) {
  return (
    <div className="sit-boxes" data-testid="sit-boxes">
      {boxes.map((b) => (
        <div key={b.period} className="sit-box" title={b.title} data-testid="sit-box" data-q={b.period}>
          <span className="sit-q">Q{b.period}</span>
          <PatternLines box={b} />
        </div>
      ))}
    </div>
  );
}

/** Four table cells (Averages, the whiteboard's team widget): the first line only, everything in the hover. */
export function PatternTds({ boxes }: { boxes: QuarterBox[] }) {
  return (
    <>
      {boxes.map((b) => {
        const line = linesOf(b)[0];
        return (
          <td key={b.period} className={`sit-cell qp-cell${b.period === 1 ? ' qgroup-start' : ''}`} title={b.title} data-testid="sit-cell" data-q={b.period}>
            {line ? <Words line={line} /> : <span className="muted">—</span>}
          </td>
        );
      })}
    </>
  );
}
