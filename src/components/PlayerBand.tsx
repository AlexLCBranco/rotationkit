// RK-54 (private site): what stands over the player page's game rows, and nothing else does: his average line, the
// 4th-quarter line, and the heading band of the chart (which games, his games as squares, the First change boxes over
// their own quarters, the column heads). On a computer the band stays under the bar while the games scroll.

import { HINTS } from '../app/hints.ts';
import type { ReactNode } from 'react';
import { formatMin } from '../app/labels.ts';
import { format, DEFAULT_Q4REST } from '../app/route.ts';
import { CLOSE_GAME } from '../domain/config.ts';
import { oneDecimal, STAT_TITLES } from '../domain/playerLine.ts';
import { averageShots } from '../app/stintWords.ts';
import { lineTotals } from '../domain/stintLine.ts';
import { playerSquare, SQUARE_WORDS } from '../domain/playerSquares.ts';
import { PARTS, partAverage, overtime, type ShowPart } from '../domain/showPart.ts';
import { formatClock, REG_PERIODS, REGULATION_LEN } from '../domain/time.ts';
import type { Filters as F } from '../domain/patterns.ts';
import { boxesHelp, type QuarterBox } from '../domain/quarterPatterns.ts';
import { useElementWidth } from '../app/hooks.ts';
import { useQuarterGaps } from '../app/phone.ts';
import { QuarterScale } from '../domain/quarterScale.ts';
import { AxisLabels, periodLabel, ZoomAxis } from './Axis.tsx';
import { PatternLines, type LinePicks } from './PatternBoxes.tsx';
import type { PlayerSelection } from './PlayerGames.tsx';
import { TipQ } from './HelpLink.tsx';
import { NotInNumbers } from './SelectionSummary.tsx';

const plural = (n: number, w = 'game') => `${n} ${w}${n === 1 ? '' : 's'}`;

interface Common {
  c: PlayerSelection;
  player: number;
  team: string;
  show?: ShowPart | undefined;
}

const SHOTS_NOTE = 'FG: of all the shots he tried, how many went in.\n3P: the same for shots from behind the three-point line.\nTO: turnovers per game (times he lost the ball).';

/** "Average, 30 games played: 34:36 · 1st half 17:20 · 2nd half 17:16 · 14.9 pts · 2.6 reb · 8.7 ast · FG 45% · 3P 38% · 2.1 TO" (RK-57). */
export function AverageLine({ c, player, team, show }: Common) {
  if (!c.avg) return null;
  const mean = (from: number, to: number) => formatMin(partAverage(c.sel.games, player, team, from, to) ?? 0);
  const ot = overtime(c.sel.games, player, team);
  const part = show && PARTS[show];
  return (
    <p className="pl-avg-top" data-testid="player-avg-top" data-games={c.avg.games}>
      <strong>Average, {plural(c.avg.games)} played:</strong>{' '}
      {part ? (
        <>
          <strong>{mean(part.from, part.to)}</strong> {part.words} minutes · whole game: {formatMin(c.avg.min)}
        </>
      ) : (
        <>
          <strong title="Minutes per game he played">{formatMin(c.avg.min)}</strong> · 1st half {mean(0, PARTS.h2.from)} · 2nd half {mean(PARTS.h2.from, REGULATION_LEN)}
          {ot && ` · overtime ${formatMin(ot.seconds / ot.games)}${ot.games > 1 ? ' a game' : ''} (${plural(ot.games)})`}
        </>
      )}{' '}
      · <span title="Points per game" data-testid="avg-pts">{oneDecimal(c.avg.pts)} pts</span> · <span title="Rebounds per game (missed shots he caught)">{oneDecimal(c.avg.reb)} reb</span> ·{' '}
      <span title="Assists per game (passes that led straight to a basket)">{oneDecimal(c.avg.ast)} ast</span> ·{' '}
      <span title={SHOTS_NOTE} data-testid="avg-shots">{averageShots(lineTotals(c.sel.games, player, team))}</span>
      <NotInNumbers n={c.noData.length} />
    </p>
  );
}

/** RK-34's rule in words, and which games each count is over. */
const FOURTH_NOTE = [
  'Overtime does not count here.',
  'The first number is over the games picked above that he played.',
  'The second number is over all his close games of this season: he started the 4th quarter, sat down in it, came back and finished it.',
  `Close game: the two teams were ${CLOSE_GAME.margin} points or less apart at some moment in the last ${formatClock(CLOSE_GAME.lastSeconds)} of the 4th quarter, or in overtime.`,
].join('\n');

/** "4th quarter: played all 12 minutes in 12 of 30 games · rested and came back to finish in 1 of 13 close games". */
export function FourthLine({ c, player, team, season, filters }: Common & { season: string; filters: F }) {
  if (!c.fullQ4.played && !c.rr) return null;
  const rr = c.rr && `${c.rr.hits} of ${plural(c.rr.close, 'close game')}`;
  return (
    <p className="pl-fourth" data-testid="fourth-line">
      <strong>4th quarter:</strong>{' '}
      <span data-testid="fq-counter">
        played all 12 minutes in {c.fullQ4.full.size} of {plural(c.fullQ4.played)}
      </span>
      {c.rr && (
        <span data-testid="rr-counter" data-hits={c.rr.hits} data-close={c.rr.close}>
          {' '}
          · rested and came back to finish in{' '}
          {c.rr.hits ? (
            <a className="link" data-testid="rr-counter-link" href={format({ view: 'q4rest', team, season, filters, q4rest: { ...DEFAULT_Q4REST, only: team, all: !c.rr.main, pick: `${team}-${player}` } })}>
              {rr}
            </a>
          ) : (
            rr
          )}
        </span>
      )}{' '}
      <TipQ text={FOURTH_NOTE} testId="fourth-note" />
    </p>
  );
}

/** How long a row stays marked after a click on its square. */
export const MARKED_MS = 2000;

/** Scroll to a game's row, clear of everything pinned over it, and mark it for a moment. */
function goToRow(id: string) {
  const row = document.querySelector<HTMLElement>(`[data-testid=player-grid] .row[data-game="${id}"]`);
  const cell = row?.firstElementChild;
  if (!row || !cell) return;
  // (a phone pins only the site's header)
  const pinned = [...document.querySelectorAll('[data-testid=header], .pb, .pl-band')].reduce((h, e) => h + e.getBoundingClientRect().height, 0);
  scrollTo({ top: cell.getBoundingClientRect().top + scrollY - pinned - 24, behavior: 'smooth' });
  row.dataset.marked = '1';
  setTimeout(() => delete row.dataset.marked, MARKED_MS);
}

/** "Played 30 of 31", one square per game (newest first) and what the squares mean. */
export function PlayerSquares({ c, player, team, only }: Common & { /** RK-55: only these games have a row now. */ only: ReadonlySet<string> | null }) {
  if (!c.marks.length) return null;
  const played = c.marks.filter((m) => m.status === 'played').length;
  return (
    <div className="pl-sq" data-testid="player-squares">
      <span className="pl-sq-head">
        Played {played} of {c.marks.filter((m) => m.status !== 'not-with-team').length}
      </span>
      <span className="sq-row" data-testid="game-squares">
        {c.marks.map((m) => {
          const s = playerSquare(m, player, team);
          return <button key={s.id} type="button" className={`sq sq-${s.look}`} title={s.text} aria-label={s.text} data-testid="game-square" data-look={s.look} data-id={s.id} disabled={!!only && !only.has(s.id)} data-click={HINTS ? 'scroll to this game below' : undefined} onClick={() => goToRow(s.id)} />;
        })}
      </span>
      <span className="sq-legend" data-testid="squares-legend">
        {SQUARE_WORDS.map(([look, words]) => (
          <span key={look}>
            <i className={`sq sq-${look}`} /> {words}
          </span>
        ))}
        <TipQ text={'One square per game, newest first. Click a square to go to that game.\nThe bars and averages count only games he played.'} testId="squares-note" />
      </span>
    </div>
  );
}

const FirstChangeHead = ({ c }: { c: PlayerSelection }) => (
  <span className="fc-head">
    First change <TipQ text={boxesHelp(c.boxes, c.sel.filters.blowout, ['Every game he played is in one line of each box. Click a line to see only its games.'])} testId="sit-key" />
  </span>
);

/** `head`: the boxes' name, on the first box's own top line (over the quarters every line of height counts). */
function Box({ box, picks, head }: { box: QuarterBox; picks: LinePicks; head?: ReactNode }) {
  return (
    <div className="fc-box" title={box.title} data-testid="sit-box" data-q={box.period}>
      <span className="sit-q">
        Q{box.period}
        {head}
      </span>
      <PatternLines box={box} picks={picks} />
    </div>
  );
}

/** The boxes in a line of their own (where the quarters are too narrow to hold them); on a phone two by two. */
export function FirstChangeLine({ c, picks, periods }: { c: PlayerSelection; picks: LinePicks; periods?: number[] | undefined }) {
  return (
    <div className="fc-line" data-testid="sit-boxes">
      <FirstChangeHead c={c} />
      <div className="fc-four">
        {c.boxes.filter((x) => !periods || periods.includes(x.period)).map((x) => (
          <Box key={x.period} box={x} picks={picks} />
        ))}
      </div>
    </div>
  );
}

/** Narrowest quarter (px) that holds a First change box: "Starts, rests 7:00 to 3:30, finishes · 3 games" on two lines. */
const BOX_MIN_PX = 167;

/** The chart's heading (a computer): the first line of the rows' grid, on the rows' own columns. */
export function PlayerBand({ c, player, team, show, summary, picks, only, chip }: Common & { summary: ReactNode; picks: LinePicks; only: ReadonlySet<string> | null; /** The picked line's name; a click lists all games again. */ chip: ReactNode }) {
  const part = show && PARTS[show];
  const boxes = part ? c.boxes.filter((x) => part.periods.includes(x.period)) : c.boxes;
  // RK-72: the boxes stand on the bars' own scale, so each is exactly over its quarter's block
  const gaps = useQuarterGaps();
  // too narrow a window: the boxes' words would not fit over their quarters, so they stand in a line of their own
  const [bars, barsW] = useElementWidth<HTMLDivElement>();
  const scale = new QuarterScale(part ? REG_PERIODS : c.periods, gaps, part?.from ?? 0, barsW);
  const over = !barsW || scale.blockWidth(REG_PERIODS) >= BOX_MIN_PX;
  const width = (p: number) => {
    const b = scale.blocks.find((x) => x.period === p)!;
    return { width: scale.span(b.a, b.b), marginLeft: b.before };
  };
  return (
    <>
    {!over && <FirstChangeLine c={c} picks={picks} periods={part?.periods} />}
    <div className="pl-band" data-testid="player-band">
      <div className="pl-band-left">
        <div>
          {summary}
          <PlayerSquares c={c} player={player} team={team} only={only} />
          {chip}
        </div>
      </div>
      <div className="pl-band-bars" ref={bars} data-testid={over ? 'sit-boxes' : undefined}>
        {!over && !part && <AxisLabels periods={c.periods} />}
        {over && <div className="fc-over">
          {boxes.map((x, i) => (
            <div key={x.period} style={width(x.period)}>
              <Box box={x} picks={picks} head={!i && <FirstChangeHead c={c} />} />
            </div>
          ))}
          {!part &&
            Array.from({ length: c.periods - REG_PERIODS }, (_, i) => REG_PERIODS + 1 + i).map((p) => (
              <div key={p} className="fc-ot" style={width(p)}>
                {periodLabel(p)}
              </div>
            ))}
        </div>}
        {part && <ZoomAxis periods={part.periods} names={!over} />}
      </div>
      <div className="gh num" data-testid="min-head" title={part ? `Minutes he played in the ${part.words} of this game` : 'Minutes he played in this game'}>
        {part ? `${part.words} min` : 'Min'}
      </div>
      <div className="gh num pv-half" title="Minutes he played in the 1st half (1st and 2nd quarter)">
        1st
      </div>
      <div className="gh num pv-half" title="Minutes he played in the 2nd half (3rd and 4th quarter, no overtime)">
        2nd
      </div>
      {(['PTS', 'REB', 'AST'] as const).map((k) => (
        <div key={k} className="gh num pv-stat" title={STAT_TITLES[k]}>
          {k}
        </div>
      ))}
    </div>
    </>
  );
}
