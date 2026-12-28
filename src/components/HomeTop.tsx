// RK-20: the top part of Home (the start page, formerly "By day"). In this order: one line saying what the site is;
// a big "Find a player or team" box (the same search as Go anywhere); "Jump back in" with the last team and the last
// player the visitor opened (hidden when there are none, as on a first visit); the 30 teams by division (RK-22's
// panel: drawn open on desktop, behind a "Pick a team" button on a phone). The day's games follow (DayView.tsx).

import { useMemo } from 'react';
import { playerHref } from '../app/links.ts';
import { goEntries, navContext } from '../app/nav.ts';
import { usePhone } from '../app/phone.ts';
import { recentPlayers } from '../app/recent.ts';
import { format, type Nav, type Route } from '../app/route.ts';
import { TIDY } from '../app/explain.ts';
import { SITE_TAGLINE } from '../app/site.ts';
import { teamName } from '../app/teams.ts';
import { TEAM_BY_TRI } from '../data/teams.ts';
import { HomeSearch } from './GoAnywhere.tsx';
import { Headshot, TeamLogo } from './Headshot.tsx';
import { useLinkContext } from './Links.tsx';
import { TeamPanel, TeamPicker } from './TeamPicker.tsx';

interface Props {
  route: Extract<Route, { view: 'day' }>;
  season: string;
  rememberedTeam: string | null;
  nav: Nav;
}

export function HomeTop({ route, season, rememberedTeam, nav }: Props) {
  const ctx = useLinkContext();
  const phone = usePhone();
  const c = navContext(route, season, rememberedTeam);
  const entries = useMemo(() => goEntries(c), [c.team, c.season, JSON.stringify(c.filters)]); // eslint-disable-line react-hooks/exhaustive-deps
  // A team → its latest game of the season shown (what the bare address used to open for a returning visitor).
  const teamRoute = (t: string): Route => ({ view: 'game', game: 'latest', team: t, season, filters: route.filters });
  const lastPlayer = recentPlayers()[0];
  const lastTeam = rememberedTeam ? TEAM_BY_TRI.get(rememberedTeam) : undefined;
  return (
    <section className="home-top" aria-label="Start" data-testid="home-top">
      {!TIDY && <h1 className="home-title">{SITE_TAGLINE}</h1>}
      <HomeSearch entries={entries} nav={nav} phone={phone} {...(TIDY ? { says: SITE_TAGLINE } : {})} />
      <div className="home-row">
        {(lastTeam || lastPlayer) && (
          <div className="home-back" data-testid="home-back">
            <h2 className="home-h2">Jump back in</h2>
            <div className="home-back-cards">
              {lastTeam && (
                <a className="home-card" href={format(teamRoute(lastTeam.tricode))} data-testid="home-back-team" data-team={lastTeam.tricode}>
                  <TeamLogo teamId={lastTeam.id} tri={lastTeam.tricode} />
                  <span className="home-card-text">
                    <span className="home-card-kind">{phone ? 'Team' : 'Last team you opened'}</span>
                    <strong>{teamName(lastTeam.tricode)}</strong>
                  </span>
                </a>
              )}
              {lastPlayer && ctx && (
                <a className="home-card" href={playerHref(ctx, { id: lastPlayer.id, team: lastPlayer.team, season: lastPlayer.season })} data-testid="home-back-player" data-player={lastPlayer.id}>
                  <Headshot id={lastPlayer.id} name={lastPlayer.name} />
                  <span className="home-card-text">
                    <span className="home-card-kind">{phone ? 'Player' : 'Last player you opened'}</span>
                    <strong>{lastPlayer.name}</strong>
                  </span>
                </a>
              )}
            </div>
          </div>
        )}
        <div className="home-teams" data-testid="home-teams">
          {phone ? (
            <TeamPicker team={null} onChange={(t) => t && nav(teamRoute(t))} label="Pick a team" prompt="Pick a team (all 30)" testId="home-team-picker" />
          ) : (
            <>
              <h2 className="home-h2">Pick a team</h2>
              <TeamPanel value={null} onPick={(t) => t && nav(teamRoute(t))} label="Pick a team" testId="home-team-picker" inline />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
