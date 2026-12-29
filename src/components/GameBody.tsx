// One game: its header line, its data note and its chart with the legend (GameView.tsx). The whiteboard's game widget has
// a look of its own (RK-49, src/rotakit/blocks.tsx) and takes only `useUsual` from here.

import { useLayoutEffect, useMemo, useRef } from 'react';
import { loadTeamGames } from '../app/data.ts';
import { useAsync } from '../app/hooks.ts';
import { formatMin, longDate, signed } from '../app/labels.ts';
import { chartHint, DATA_NOTE, FOUL_COLORS, TIDY } from '../app/explain.ts';
import type { ReadoutSettings } from '../app/readoutSettings.ts';
import { teamName } from '../app/teams.ts';
import type { ScheduleTags } from '../domain/scheduleTags.ts';
import { seasonOf } from '../domain/season.ts';
import { REG_PERIODS } from '../domain/time.ts';
import type { Game, GameIndexEntry, QualityNote } from '../domain/types.ts';
import { usualFor, usualSelection, type Usual } from '../domain/usual.ts';
import { ReportLink } from './Footer.tsx';
import { BroadcastTags, GameBadge } from './GameBadge.tsx';
import { GameChart, totalPlayed, type Cursor } from './GameChart.tsx';
import { GameLinks } from './GameLinks.tsx';
import { CursorPanel, LineupList, QuarterTable, segmentsByTeam, useGameNames } from './GamePanels.tsx';
import { TeamCellLogo } from './Headshot.tsx';
import { HelpLink } from './HelpLink.tsx';
import { LegendLine, LegendQ } from './Legend.tsx';
import { PlayerLink, TeamLink } from './Links.tsx';
import { ScheduleChips } from './ScheduleChips.tsx';
import { LiveLine } from './Live.tsx';
import type { LiveState } from '../app/livePoll.ts';

/** Plain-words line for a data-quality note, using the game's own numbers (the player's name links to his page). */
function qualityLine(g: Game, q: QualityNote): React.ReactNode {
  const p = g.players.find((x) => q.player === `${x.name} (${x.team})`);
  const verdict = q.verdict === 'box-score' ? `The box score looks wrong (${q.why}).` : `Unresolved (${q.why}).`;
  const who = (rest: string) =>
    p ? (
      <>
        <PlayerLink id={p.id} team={p.team} season={seasonOf(g.id)}>
          {p.name}
        </PlayerLink>
        {rest}
      </>
    ) : (
      `${q.player ?? 'Game'}${rest}`
    );
  if (p && q.check === 'minutes') return who(` — minutes: play-by-play ${formatMin(totalPlayed(p))} vs box score ${formatMin(p.min)}. ${verdict}`);
  if (p && q.check === 'plus-minus') {
    const pbp = p.stints.reduce((s, st) => s + st[2], 0);
    return who(` — +/-: play-by-play ${signed(pbp)} vs box score ${signed(p.pm)}. ${verdict}`);
  }
  return who(` — ${q.check}: ${q.detail}. ${verdict}`);
}


export function GameHeader({ g, team, entry, label, ours, theirs, live }: { g: Game; /** RK-68: being played, or just over and not in our data yet. */ live?: LiveState | undefined; team: string; label?: string | undefined; entry: GameIndexEntry | undefined; ours: ScheduleTags | undefined; theirs: ScheduleTags | undefined }) {
  const opp = g.home.tri === team ? g.away.tri : g.home.tri;
  // RK-27: when the date wraps under the score it starts its line, so its leading "·" hides.
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const h = title.current;
    if (!h) return;
    const check = () => {
      const date = h.querySelector<HTMLElement>('[data-testid=game-title-date]');
      const first = h.firstElementChild;
      if (!date || !first) return;
      date.classList.remove('wrapped');
      const a = first.getBoundingClientRect();
      const b = date.getBoundingClientRect();
      date.classList.toggle('wrapped', b.top >= a.bottom - 1);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(h);
    return () => ro.disconnect();
  }, [g.id]);
  return (
    <div className="game-head" data-testid="game-head">
      <h1 className="title game-title" ref={title}>
        <TeamCellLogo tri={g.away.tri} decorative />
        <TeamLink team={g.away.tri} season={seasonOf(g.id)} title={teamName(g.away.tri)}>
          {g.away.tri}
        </TeamLink>{' '}
        {g.away.score} <span className="muted">@</span>{' '}
        <TeamLink team={g.home.tri} season={seasonOf(g.id)} title={teamName(g.home.tri)}>
          {g.home.tri}
        </TeamLink>{' '}
        {g.home.score}
        <TeamCellLogo tri={g.home.tri} decorative />
        <span className="muted" data-testid="game-title-date">
          {/* RK-27: the "·" only between the score and the date on one line, never at the start of a line */}
          <span className="gt-sep">· </span>
          {longDate(g.date)}
          {g.soFar !== undefined ? '' : g.periods > REG_PERIODS ? ` · Final/${g.periods === 5 ? 'OT' : `${g.periods - REG_PERIODS}OT`}` : ' · Final'}
        </span>
        {live && <LiveLine live={live} />}
        {g.soFar === undefined && <GameBadge g={g} />}
        <BroadcastTags tv={entry?.tv} cup={entry?.cup} id={g.id} label={label} />
        <GameLinks g={g} />
      </h1>
      <div className="head-tags">
        {[
          [team, ours],
          [opp, theirs],
        ].map(([t, tags]) => (
          <span key={t as string} className="head-team-tags" data-testid="header-tags" data-team={t as string}>
            <strong>
              <TeamLink team={t as string} season={seasonOf(g.id)}>
                {t as string}
              </TeamLink>
            </strong>
            <ScheduleChips tags={tags as ScheduleTags | undefined} />
          </span>
        ))}
        <HelpLink section="schedule" />
      </div>
    </div>
  );
}


export interface ChartSettings {
  trouble: boolean;
  compact: boolean;
  showUsual: boolean;
  readout: ReadoutSettings;
}


/** RK-24: the chart's legend and hints, in one place (desktop: under the chart; phone: behind the "?"). */
function ChartHints({ trouble, phone }: { trouble: boolean; phone: boolean }) {
  const tidy = TIDY && !phone; // (a phone has all of it behind one "?")
  return (
    <>
      <span className="legend-part" data-testid="trouble-legend">
        {trouble ? (
          <>
            <span className="gc-legend-title">Foul Trouble:</span>
            <span>
              <i className="lvl-ok" /> No trouble
            </span>
            <span>
              <i className="lvl-caution" /> Caution
            </span>
            <span>
              <i className="lvl-trouble" /> Foul trouble
            </span>
            {!tidy && <span className="muted">{FOUL_COLORS}</span>}
            <HelpLink section="fouls" says={tidy ? FOUL_COLORS : undefined} />
          </>
        ) : (
          <span className="muted">Foul-trouble colors off (⚙ Settings)</span>
        )}
      </span>
      {tidy ? (
        <span className="legend-part help-q-labelled" data-testid="chart-hint">
          The chart <HelpLink section="bar" says={`${chartHint(false)}\nWhat is a bar?`} />
        </span>
      ) : (
        <>
          <span className="legend-part muted" data-testid="chart-hint">
            {chartHint(phone)}
          </span>
          <span className="legend-part help-q-labelled">
            What is a bar? <HelpLink section="bar" />
          </span>
        </>
      )}
    </>
  );
}


/** "⚠ Data note" box for a game with data-quality notes (Games and Q4 tabs). */
export function QualityWarning({ g }: { g: Game }) {
  if (!g.quality) return null;
  return (
    <div className="warn box" data-testid="quality-warning">
      <strong>⚠ Data note.</strong> <HelpLink section="datanote" says={TIDY ? DATA_NOTE : undefined} /> {!TIDY && `${DATA_NOTE} `}The box score disagrees for:
      <ul>
        {g.quality.map((q, i) => (
          <li key={i}>{qualityLine(g, q)}</li>
        ))}
      </ul>
      <ReportLink className="report-link in-note" />
    </div>
  );
}

/** The "usual" overlay: each team's previous 10 games of the season (this game excluded), per player. */
export function useUsual(g: Game): Map<number, Usual> {
  const season = seasonOf(g.id);
  const teamGames = useAsync(() => Promise.all([loadTeamGames(season, g.away.tri), loadTeamGames(season, g.home.tri)]), [season, g.away.tri, g.home.tri]);
  return useMemo(() => {
    const m = new Map<number, Usual>();
    if (teamGames.status !== 'ok') return m;
    [g.away.tri, g.home.tri].forEach((tri, i) => {
      const sel = usualSelection(teamGames.value[i]!, g, tri);
      for (const p of g.players) {
        if (p.team !== tri) continue;
        const u = usualFor(sel, p.id);
        if (u) m.set(p.id, u);
      }
    });
    return m;
  }, [teamGames, g]);
}

/** The game chart with its data note, the pinned moment's lineups and the legend. */
export function GameBody({
  g,
  settings,
  cursor,
  setCursor,
  first,
}: {
  g: Game;
  settings: ChartSettings;
  cursor: Cursor | null;
  setCursor: (c: Cursor | null) => void;
  /** Selected team: its rows first (null = away first). */
  first: string | null;
}) {
  const segments = useMemo(() => segmentsByTeam(g), [g]);
  const { trouble, compact, showUsual, readout } = settings;
  const names = useGameNames(g);
  const usual = useUsual(g);
  return (
    <>
      <QualityWarning g={g} />
      {cursor?.pinned && (
        <div className="gc-sticky-panel">
          <CursorPanel g={g} cursor={cursor} segments={segments} names={names} onClose={() => setCursor(null)} />
        </div>
      )}
      <GameChart
        g={g}
        trouble={trouble}
        cursor={cursor}
        setCursor={setCursor}
        names={names}
        segments={segments}
        readout={readout}
        usual={showUsual ? usual : null}
        compact={compact}
        first={first}
        hint={
          <LegendQ label="What the colors and marks mean" testId="chart-legend">
            <ChartHints trouble={trouble} phone />
          </LegendQ>
        }
      />
      <LegendLine testId="chart-legend">
        <ChartHints trouble={trouble} phone={false} />
      </LegendLine>
      {[g.away, g.home].map((t) => (
        <section key={t.tri} className="team-extras">
          <h2>
            <TeamLink team={t.tri} season={seasonOf(g.id)}>
              {t.tri}
            </TeamLink>
            : minutes & fouls by quarter
          </h2>
          <QuarterTable g={g} team={t.tri} />
          <LineupList g={g} team={t.tri} segs={segments[t.tri]!} names={names} onPick={(time) => setCursor({ t: time, pinned: true })} />
        </section>
      ))}
    </>
  );
}
