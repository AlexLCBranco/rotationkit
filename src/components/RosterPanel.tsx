// RK-6: the player's team on the player page — team name (→ its page) and every roster player (→ his page, filters
// kept); the current player highlighted. Desktop: a narrow column left of the page. Phone: a "Roster" toggle.

import { HINTS } from '../app/hints.ts';
import { ROSTER_MINUTES, TIDY } from "../app/explain.ts";
import { TipQ } from "./HelpLink.tsx";
import { useState } from "react";
import { loadSchedule, loadSeasonAppearances, loadTeamGames } from "../app/data.ts";
import { useAsync } from "../app/hooks.ts";
import { formatMin } from "../app/labels.ts";
import { useHalf, usePhone } from "../app/phone.ts";
import { teamName } from "../app/teams.ts";
import { TEAM_BY_TRI } from "../data/teams.ts";
import { rosterTeams, teamRoster } from "../domain/roster.ts";
import { MINE } from "../app/watch.ts";
import { Star } from "./Mine.tsx";
import { NoteDot } from "./Notes.tsx";
import { TeamLogo } from "./Headshot.tsx";
import { PlayerLink, TeamLink } from "./Links.tsx";
import { missingGames } from "../app/notLoaded.ts";
import { IS_PRIVATE } from "../app/site.ts";
import { lastPlayed } from "../domain/nextGame.ts";
import { RosterTools } from "./Tools.tsx";
import { inSet } from "../domain/gameSet.ts";

export function RosterPanel({
  season,
  team: routeTeam,
  player,
  underPlayer = false,
}: {
  season: string;
  team: string;
  player: number;
  /** RK-52: it stands right under his team's name: that name is not written again (a computer). */
  underPlayer?: boolean;
}) {
  const half = useHalf();
  const phone = usePhone() || half; // RK-71: half of a screen: the bars get the room, the roster opens on a click
  const [open, setOpen] = useState(false);
  const data = useAsync(async () => {
    const idx = await loadSeasonAppearances(season);
    const { team, others } = rosterTeams(idx, player, routeTeam);
    // RK-13: minutes per game over the regular season only, as before postseason games existed in the data.
    const all = await loadTeamGames(season, team);
    const games = all.filter((g) => inSet(g.id));
    // RK-63 (private site): his team's last game, for the box score button of every line
    const last = IS_PRIVATE ? lastPlayed(all, missingGames(await loadSchedule(season).catch(() => null), new Set(all.map((g) => g.id)), team), team, season) : null;
    return { team, others, last, roster: teamRoster(games, team, idx) };
  }, [season, player, routeTeam]);
  const shown = !phone || open;
  const team = data.status === "ok" ? data.value.team : routeTeam;
  const named = !underPlayer || phone || team !== routeTeam;
  return (
    <aside
      className={`pl-roster${phone ? " phone" : ""}`}
      data-testid="roster"
      data-team={team}
    >
      {phone && (
        <button
          type="button"
          className="pl-roster-toggle"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          data-click={HINTS ? `${open ? 'close' : 'open'} the roster` : undefined}
          data-testid="roster-toggle"
        >
          {open ? "▾" : "▸"} Roster · {team}
        </button>
      )}
      {shown && (
        <div className="pl-roster-body" data-testid="roster-body">
          {named && <h2 className="pl-roster-team">
            <TeamLogo teamId={TEAM_BY_TRI.get(team)?.id ?? 0} tri={team} />
            <TeamLink
              team={team}
              season={season}
              {...(HINTS ? {} : { title: `${teamName(team)} rotations` })}
            >
              {teamName(team)}
            </TeamLink>
          </h2>}
          {data.status === "ok" && data.value.others.length > 0 && (
            <p className="pl-roster-others muted" data-testid="roster-others">
              Also this season:{" "}
              {data.value.others.map((t, i) => (
                <span key={t}>
                  {i > 0 && ", "}
                  <TeamLink team={t} season={season} title={teamName(t)}>
                    {t}
                  </TeamLink>
                </span>
              ))}
            </p>
          )}
          {data.status === "loading" && <p className="muted">Loading…</p>}
          {data.status === "error" && (
            <p className="error">Could not load the roster.</p>
          )}
          {TIDY && data.status === "ok" && (
            <p className="pl-roster-head muted">
              Min <TipQ text={ROSTER_MINUTES} testId="roster-note" />
            </p>
          )}
          {data.status === "ok" && (
            <ol className="pl-roster-list">
              {data.value.roster.map((p) => (
                <li
                  key={p.id}
                  aria-current={p.id === player ? "true" : undefined}
                  data-testid="roster-player"
                  data-player={p.id}
                >
                  <PlayerLink
                    id={p.id}
                    team={team}
                    season={season}
                    title={p.fullName}
                  >
                    {p.name}
                    {MINE && <NoteDot id={p.id} />}
                  </PlayerLink>
                  {MINE && <Star id={p.id} name={p.fullName} className="quiet" />}
                  <span className="muted pl-roster-min">
                    {p.gp ? formatMin(p.min / p.gp) : "—"}
                  </span>
                  {IS_PRIVATE && !phone && <RosterTools name={p.fullName} team={team} last={data.value.last} />}
                </li>
              ))}
            </ol>
          )}
          {!TIDY && data.status === "ok" && (
            <p className="pl-roster-note muted">{ROSTER_MINUTES}</p>
          )}
        </div>
      )}
    </aside>
  );
}
