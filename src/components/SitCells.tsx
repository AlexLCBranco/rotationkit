// RK-31: "When he sits" in plain words, one box per quarter: "sits 2:50" (first time he leaves the court, usual clock)
// and / or "in 8:10" (first time he comes in), one per line; "—" when nothing was seen in 3+ games. Hover (tap on a
// phone, TapTips) gives the full sentence with the count. Same numbers as `sitPattern`.

import { sitCells, sitPattern, type QuarterAverages, type Selection, type SitCell } from '../domain/patterns.ts';
import { PlayerName } from './PlayerName.tsx';

/** Every player's four boxes over a selection. */
export const sitOf = (sel: Selection, players: readonly { id: number }[]) => new Map(players.map((p) => [p.id, sitCells(sitPattern(sel, p.id))]));

function Lines({ cell }: { cell: SitCell }) {
  if (!cell.lines.length) return <span className="muted">—</span>;
  return (
    <>
      {cell.lines.map((l) => (
        <span key={l.kind} className={`sit-${l.kind}`} data-kind={l.kind}>
          {l.text}
        </span>
      ))}
    </>
  );
}

/** Four table cells, Q1 to Q4 (Averages' "Minutes & fouls" table). */
export function SitTds({ cells }: { cells: SitCell[] }) {
  return (
    <>
      {cells.map((c) => (
        <td key={c.period} className={`sit-cell${c.period === 1 ? ' qgroup-start' : ''}`} title={c.title} data-testid="sit-cell" data-q={c.period}>
          <Lines cell={c} />
        </td>
      ))}
    </>
  );
}

/** Their four headings. */
export function SitHeads() {
  return (
    <>
      {['Q1', 'Q2', 'Q3', 'Q4'].map((q, i) => (
        <th key={q} className={`sit-head${i === 0 ? ' qgroup-start' : ''}`}>
          {q}
        </th>
      ))}
    </>
  );
}

/** RK-48: only the first changes of a team's players, in the order of the "Minutes & fouls" table (most minutes first). */
export function FirstChangeTable({ sel, qa, names }: { sel: Selection; qa: QuarterAverages[]; names: Map<number, string> }) {
  const sit = sitOf(sel, qa);
  return (
    <>
      <table className="tbl" data-testid="first-change-table">
        <thead>
          <tr>
            <th className="name-col">Player</th>
            <SitHeads />
          </tr>
        </thead>
        <tbody>
          {qa.map((p) => (
            <tr key={p.id} data-testid="first-change-row" data-player={p.id}>
              <td className="name-cell">
                <PlayerName id={p.id} name={p.name} short={names.get(p.id) ?? p.name} team={sel.team} season={sel.season} />
              </td>
              <SitTds cells={sit.get(p.id)!} />
            </tr>
          ))}
        </tbody>
      </table>
      <SitKey cells={qa.flatMap((p) => sit.get(p.id)!)} />
    </>
  );
}

/** The player page's line: the four boxes and the sentence that explains them. */
export function SitLine({ cells }: { cells: SitCell[] }) {
  return (
    <div className="sit-line" data-testid="sit-line">
      <strong>First change (usual clock):</strong>
      <SitBoxes cells={cells} />
      <SitKey cells={cells} />
    </div>
  );
}

/** The same four boxes on the player page, each with its quarter's name. */
export function SitBoxes({ cells }: { cells: SitCell[] }) {
  return (
    <div className="sit-boxes" data-testid="sit-boxes">
      {cells.map((c) => (
        <div key={c.period} className="sit-box" title={c.title} data-testid="sit-box" data-q={c.period}>
          <span className="sit-q">Q{c.period}</span>
          <Lines cell={c} />
        </div>
      ))}
    </div>
  );
}

/** What the boxes mean, with real examples from the cells shown (first "sits" and first "in" found). */
export function SitKey({ cells }: { cells: SitCell[] }) {
  const lines = cells.flatMap((c) => c.lines.map((l) => ({ ...l, period: c.period })));
  const out = lines.find((l) => l.kind === 'out');
  const inn = lines.find((l) => l.kind === 'in');
  const clock = (t: string) => t.replace(/^\S+ /, '');
  return (
    <p className="muted sit-key" data-testid="sit-key">
      {out && (
        <>
          "{out.text}" = he usually leaves the court for the first time in that quarter with {clock(out.text)} left.{' '}
        </>
      )}
      {inn && (
        <>
          "{inn.text}" = he usually comes in with {clock(inn.text)} left.{' '}
        </>
      )}
      "—" = no change seen in 3 or more games. Hover or tap a box for the full sentence.
    </p>
  );
}
