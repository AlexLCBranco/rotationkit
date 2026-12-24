// RK-48: what each widget shows once its data is there: the site's own blocks, put together. No fetching here, so the
// tests can draw them from a fixture next to the page's own view of the same data.

import { useState } from 'react';
import { format, type Route } from '../app/route.ts';
import { longDate } from '../app/labels.ts';
import { DEFAULT_READOUT } from '../app/readoutSettings.ts';
import { teamName } from '../app/teams.ts';
import { DEFAULT_FILTERS, quarterAverages, type Filters } from '../domain/patterns.ts';
import { scheduleTags } from '../domain/scheduleTags.ts';
import { seasonOf } from '../domain/season.ts';
import type { Game, GameIndexEntry, ScheduleEntry } from '../domain/types.ts';
import { whyNoData } from '../components/DeepLink.tsx';
import { GameBody, GameHeader, type ChartSettings } from '../components/GameBody.tsx';
import type { Cursor } from '../components/GameChart.tsx';
import { TeamCellLogo } from '../components/Headshot.tsx';
import { LinkCtx, TeamLink } from '../components/Links.tsx';
import { PlayerGames, PlayerHead, playerSelection, type PlayerData } from '../components/PlayerGames.tsx';
import { SelectionSummary } from '../components/SelectionSummary.tsx';
import { FirstChangeTable, SitLine } from '../components/SitCells.tsx';

/** A row that opens a page on the site opens it in a new tab here. */
const open = (r: Route) => void window.open(format(r), '_blank', 'noopener');

export interface Who {
  data: PlayerData;
  season: string;
  team: string;
  filters: Filters;
}

const links = ({ season, team, filters }: Omit<Who, 'data'>) => ({ seasons: [season], season, filters, team });

export function PlayerBlock({ player, bars, ...who }: Who & { player: number; bars: boolean }) {
  const { data, season, team, filters } = who;
  const c = playerSelection(data, season, team, player, filters);
  return (
    <LinkCtx.Provider value={links(who)}>
      <PlayerHead player={player} name={c.fullName} tag={c.tag} team={team} season={season} />
      <SelectionSummary sel={c.sel} missing={c.noData.length} names={c.names} seasons={[]} />
      {bars ? <PlayerGames c={c} data={data} team={team} season={season} filters={filters} nav={open} barPoints={DEFAULT_READOUT.barPoints} /> : <SitLine cells={c.sit} />}
    </LinkCtx.Provider>
  );
}

export function TeamFirstChange(who: Who) {
  const { data, season, team, filters } = who;
  const c = playerSelection(data, season, team, 0, filters);
  return (
    <LinkCtx.Provider value={links(who)}>
      <h1 className="title" data-testid="first-change-title">
        <TeamCellLogo tri={team} decorative />
        <TeamLink team={team}>{teamName(team)}</TeamLink>
        <span className="muted">First change (usual clock)</span>
      </h1>
      <SelectionSummary sel={c.sel} missing={c.noData.length} names={c.names} seasons={[]} />
      {c.sel.games.length > 0 && <FirstChangeTable sel={c.sel} qa={quarterAverages(c.sel)} names={c.names} />}
    </LinkCtx.Provider>
  );
}

const SETTINGS: ChartSettings = { trouble: true, compact: false, showUsual: true, readout: DEFAULT_READOUT };

export function GameBlock({ g, index, schedule, team }: { g: Game; index: GameIndexEntry[]; schedule: ScheduleEntry[] | null; team: string | null }) {
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const season = seasonOf(g.id);
  const first = team && (g.home.tri === team || g.away.tri === team) ? team : null;
  const mine = first ?? g.home.tri;
  const theirs = g.home.tri === mine ? g.away.tri : g.home.tri;
  const sched = schedule ?? index;
  const tags = (t: string) => scheduleTags(sched, t).get(g.id);
  return (
    <LinkCtx.Provider value={links({ season, team: mine, filters: DEFAULT_FILTERS })}>
      <GameHeader
        g={g}
        team={mine}
        label={schedule?.find((e) => e.id === g.id)?.label}
        entry={index.find((e) => e.id === g.id)}
        ours={tags(mine)}
        theirs={tags(theirs)}
        href={format({ view: 'game', game: g.id, team: first, season, filters: DEFAULT_FILTERS })}
      />
      <GameBody g={g} settings={SETTINGS} cursor={cursor} setCursor={setCursor} first={first} extras={false} />
    </LinkCtx.Provider>
  );
}

/** A game with no chart: which one it is, and why. */
export function NoGame({ id, entry }: { id: string; entry: ScheduleEntry | undefined }) {
  const name = (tri: string) => (tri ? teamName(tri) : 'TBD');
  return entry ? (
    <p data-testid="game-missing">
      {name(entry.away)} @ {name(entry.home)} · {longDate(entry.date)}
      <br />
      <span className="not-loaded">{whyNoData(entry)}</span>
    </p>
  ) : (
    <p className="muted" data-testid="game-missing">
      We have no game {id} in our data.
    </p>
  );
}
