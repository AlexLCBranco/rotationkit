// RK-63 (private site): from a player, one click to the owner's other tools: the StatMuse builder about him, his team's
// last box score, its schedule on CalendarKit and the whiteboard's board of its next game; RK-73: databallr's WOWY and Stat Line Shift. Each opens a new tab. The
// addresses are in app/gameLinks.ts.

import { boxScoreUrl, gameBoardUrl, statLineShiftUrl, statmuseUrl, teamScheduleUrl, wowyUrl } from '../app/gameLinks.ts';
import { shortDate } from '../app/labels.ts';
import { teamName } from '../app/teams.ts';
import { lastPlayed, nextGame, type PlayedGame } from '../domain/nextGame.ts';
import { easternToday } from '../domain/today.ts';
import type { PlayerData } from './PlayerGames.tsx';

function Tool({ id, label, href, what, click }: { id: string; label: string; href: string; what: string; click: string }) {
  return (
    <a className="tool" href={href} target="_blank" rel="noopener noreferrer" title={what} aria-label={`${label}: ${what}`} data-click={`${click} in a new tab`} data-testid={`tool-${id}`} onClick={(e) => e.stopPropagation()}>
      {label}
    </a>
  );
}

const Statmuse = ({ name }: { name: string }) => <Tool id="statmuse" label="StatMuse" href={statmuseUrl(name)} what={`${name}'s stats`} click="open him on the StatMuse builder" />;

function Box({ last, team }: { last: PlayedGame | null; team: string }) {
  const href = last && boxScoreUrl(last);
  if (!href) return null;
  const home = last.home === team;
  return <Tool id="box" label="Box" href={href} what={`${team}'s last game: ${shortDate(last.date)} ${home ? 'vs' : '@'} ${home ? last.away : last.home}`} click="open the box score on Hoops Junkie" />;
}

/** The row under his team. In the order of the marks on his bets: box score, calendar, board. */
export function PlayerTools({ id, name, team, season, data }: { id: number; name: string; team: string; season: string; data: PlayerData }) {
  const next = nextGame(data.schedule, team, new Set([...data.played, ...data.missing.map((e) => e.id)]), easternToday());
  return (
    <div className="tools" data-testid="player-tools">
      <Statmuse name={name} />
      <Box last={lastPlayed(data.games, data.missing, team, season)} team={team} />
      <Tool id="cal" label="CAL" href={teamScheduleUrl(team)} what={`All games of the ${teamName(team)}`} click="open their schedule on CalendarKit" />
      {next && <Tool id="board" label="Board" href={gameBoardUrl(next.id)} what={`${team}'s next game: ${shortDate(next.date)}${next.opp ? ` ${next.home ? 'vs' : '@'} ${next.opp}` : ''}`} click="open this game's board on the whiteboard" />}
      {/* RK-73: databallr, opened on him */}
      <Tool id="wowy" label="WOWY" href={wowyUrl({ id, team, season })} what={`How the ${teamName(team)} do with ${name} on the court, and without him`} click="open him on databallr" />
      <Tool id="shift" label="Stat line shift" href={statLineShiftUrl({ id, team, season })} what={`How ${name}'s numbers change when a teammate does not play. Pick the teammate there`} click="open him on databallr" />
    </div>
  );
}

/** On a roster line, while the mouse is on it. */
export function RosterTools({ name, team, last }: { name: string; team: string; last: PlayedGame | null }) {
  return (
    <span className="tools in-row" data-testid="roster-tools">
      <Statmuse name={name} />
      <Box last={last} team={team} />
    </span>
  );
}

