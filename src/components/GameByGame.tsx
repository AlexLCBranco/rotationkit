// Averages "Game by game" view: per player (same order and "Rarely used" group as the other views), one thin strip per
// game of his actual stints in the selection's last 5 games, newest on top, on the shared quarter axis (Q1–Q4).
// A game he missed shows an empty strip with the reason. Clicking a strip opens that game.

import { HINTS, OPEN_CHART } from '../app/hints.ts';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { formatMin, shortDate } from '../app/labels.ts';
import { format, type Route } from '../app/route.ts';
import { chartLayout } from '../domain/chartLayout.ts';
import { axisTicks, periodName } from '../domain/gameChart.ts';
import { lastGames, playerStrips, GAME_BY_GAME } from '../domain/gameByGame.ts';
import type { AppearanceIndex } from '../domain/availability.ts';
import { teamPatternRows, type Selection, type TeamPattern } from '../domain/patterns.ts';
import { periodEnd, periodStart, REGULATION_LEN } from '../domain/time.ts';
import { COLS } from './GameChart.tsx';
import { usePhone } from '../app/phone.ts';
import { Headshot } from './Headshot.tsx';
import { PlayerLink, TeamLink } from './Links.tsx';
import { RareToggle } from './PatternChart.tsx';

const STRIP_PX = 10;

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  // RK-37: measured before the first paint, so the squares never re-wrap (and the rows never jump) after it.
  useLayoutEffect(() => {
    if (!ref.current) return;
    setW(ref.current.getBoundingClientRect().width);
    const ro = new ResizeObserver(([e]) => setW(e!.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

interface Props {
  sel: Selection;
  tp: TeamPattern;
  names: Map<number, string>;
  idx: AppearanceIndex;
  showRare: boolean;
  onToggleRare: () => void;
  /** RK-56: what a click on this player's row does; none = nothing. */
  rowClick?: ((id: number) => string) | undefined;
  nav: (r: Route) => void;
  /** RK-21: the player's game squares and his "out last N" / "back N" tag. */
  squares: (id: number, perLine: number) => React.ReactNode;
  badge: (id: number) => React.ReactNode;
  /** RK-28: desktop name column width for the page. */
  nameW: number;
}

export function GameByGame({ sel, tp, names, idx, showRare, onToggleRare, rowClick, nav, squares, badge, nameW }: Props) {
  const phone = usePhone();
  const [boxRef, boxW] = useWidth<HTMLDivElement>();
  // RK-28: on a computer the name column is as wide as the page's longest name (`nameW`).
  const left = phone ? COLS.phone.left : nameW;
  // RK-37: the squares get their own column after a gap, never over the chart.
  const { W, perLine, gpWidth, gap } = chartLayout(boxW, left, tp.games, phone);
  const cols = { left, pf: gap + gpWidth };
  const k = W / REGULATION_LEN;
  const ticks = useMemo(() => axisTicks(4), []);
  const games = useMemo(() => lastGames(sel.games), [sel.games]);
  const rows = useMemo(() => teamPatternRows(tp), [tp]);
  const gameRoute = (id: string): Route => ({ view: 'game', game: id, team: sel.team, season: sel.season, filters: sel.filters });
  const grid = (
    <>
      {ticks.map((x) =>
        x.t === periodStart(x.period) ? (
          x.period > 1 && <i key={x.t} className="gc-divider" style={{ left: x.t * k, top: 2, height: STRIP_PX }} />
        ) : (
          <i key={x.t} className="gc-grid" style={{ left: x.t * k, top: 2, height: STRIP_PX }} />
        ),
      )}
    </>
  );

  const renderPlayer = ({ player: p, rarelyUsed }: (typeof rows)[number]) => {
    const strips = playerStrips(games, sel.team, p.id, idx);
    return (
      <div className={`gbg-player${rarelyUsed ? ' rare' : ''}`} key={p.id} data-testid="player-row" data-player={p.id} data-rare={rarelyUsed}>
        <div className="gc-row gbg-head" data-click={rowClick?.(p.id)}>
          <div className="gc-left gc-sticky">
            <Headshot id={p.id} name={p.name} />
            <span className="gc-namebox">
              <span className="gc-name" title={p.name}>
                <PlayerLink id={p.id} team={sel.team} season={sel.season}>
                  {/* RK-29: full name on a computer, last name on a phone */}
                  {phone ? (names.get(p.id) ?? p.name) : p.name}
                </PlayerLink>
              </span>
              {badge(p.id)}
            </span>
            <span className="gc-min">{formatMin(p.avgMin)}</span>
          </div>
          <div className="gc-track" style={{ width: W }} />
          <div className="gc-pf gc-gp gc-sticky-r" data-testid="gp" data-played={p.gamesPlayed} style={{ width: gpWidth, marginLeft: gap }}>
            {squares(p.id, perLine)}
          </div>
        </div>
        {strips.map((s) => (
          <div
            key={s.game.id}
            className={`gc-row gbg-game clickable${s.played ? '' : ' gbg-off'}`}
            onClick={() => nav(gameRoute(s.game.id))}
            title={`${shortDate(s.game.date)} ${s.home ? 'vs' : '@'} ${s.opp} — open the game`}
            data-click={HINTS ? OPEN_CHART : undefined}
            data-testid="gbg-strip"
            data-game={s.game.id}
            data-played={s.played}
          >
            <div className="gc-left gc-sticky gbg-label">
              <a href={format(gameRoute(s.game.id))} onClick={(e) => e.stopPropagation()} className="gbg-date">
                {shortDate(s.game.date)}
              </a>
              <span className="muted">{s.home ? 'vs' : '@'}</span>
              <TeamLink team={s.opp} season={sel.season}>
                {s.opp}
              </TeamLink>
            </div>
            <div className="gc-track" style={{ width: W, height: STRIP_PX + 4 }}>
              <i className="gc-band" style={{ top: 2, height: STRIP_PX }} />
              {grid}
              {s.stints.map(([a, b]) => (
                <i
                  key={a}
                  className="gbg-bar"
                  style={{ left: a * k, width: Math.max(2, (b - a) * k), top: 2, height: STRIP_PX }}
                  data-testid="gbg-stint"
                  data-start={a}
                  data-end={b}
                  title={`${formatMin(b - a)}`}
                />
              ))}
              {!s.played && (
                <span className="gbg-missed" data-testid="gbg-missed">
                  {s.missed}
                </span>
              )}
            </div>
            <div className="gc-pf gc-gp gc-sticky-r gbg-min" data-testid="gbg-min" style={{ width: gpWidth, marginLeft: gap }}>
              {s.played ? formatMin(s.stints.reduce((x, [a, b]) => x + b - a, 0) + s.otSeconds) : '—'}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="gc-box" ref={boxRef} data-testid="game-by-game" style={{ '--gc-left': `${cols.left}px` } as React.CSSProperties}>
      <div className="gc-content" style={{ width: cols.left + W + cols.pf }}>
        <div className="gc-row gc-axis">
          <div className="gc-left gc-sticky gc-colhead">
            <span className="gc-name">Player / game</span>
            <span className="gc-min">MIN</span>
          </div>
          <div className="gc-track" style={{ width: W }}>
            {[1, 2, 3, 4].map((q) => (
              <span key={q} className="gc-qname" style={{ left: periodStart(q) * k, width: (periodEnd(q) - periodStart(q)) * k }}>
                {periodName(q)}
              </span>
            ))}
            {ticks.map((x) => (
              <span key={x.t} className="gc-clock" style={{ left: x.t * k }}>
                {x.label}
              </span>
            ))}
          </div>
          <div className="gc-pf gc-gp gc-sticky-r gc-colhead" title="One square per game of this selection, newest first (player line); minutes that game" style={{ width: gpWidth, marginLeft: gap }}>
            Games
          </div>
        </div>
        {rows.filter((r) => !r.rarelyUsed).map(renderPlayer)}
        {rows.some((r) => r.rarelyUsed) && <RareToggle count={rows.filter((r) => r.rarelyUsed).length} games={tp.games} open={showRare} onToggle={onToggleRare} />}
        {showRare && rows.filter((r) => r.rarelyUsed).map(renderPlayer)}
      </div>
    </div>
  );
}

/** RK-24: Game by game's legend (under the chart on desktop, behind the "?" on a phone). */
export function GameByGameLegend({ sel, phone }: { sel: Selection; phone: boolean }) {
  const games = lastGames(sel.games);
  return (
    <span className="legend-part" data-testid="gbg-legend">
      <span className="gc-legend-title">Game by game:</span>
      <span className="muted">
        his actual stints in the last {Math.min(GAME_BY_GAME.games, games.length)} game{games.length === 1 ? '' : 's'} of this selection, newest on top · {phone ? 'tap' : 'click'} a strip
        to open the game{games.some((g) => g.periods > 4) ? ' · overtime is not shown (MIN includes it)' : ''}
      </span>
    </span>
  );
}
