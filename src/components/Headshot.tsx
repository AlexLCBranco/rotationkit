import { useState } from 'react';
import { teamColor, teamName } from '../app/teams.ts';
import { TEAM_BY_TRI } from '../data/teams.ts';

/** NBA headshot with a silent fallback to initials if the image fails. */
export function Headshot({ id, name }: { id: number; name: string }) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[A-Za-zÀ-ž]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  if (failed) return <span className="headshot initials" aria-hidden>{initials}</span>;
  return (
    <img
      className="headshot"
      src={`https://cdn.nba.com/headshots/nba/latest/260x190/${id}.png`}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

/** Team logo with a fallback to the tricode. */
/** A logo that cannot load (cdn.nba.com refuses some networks, e.g. CI runners): the team's colour as a small square
 * in exactly the logo's box, so nothing around it moves or wraps (2026-12-15). */
const fallbackStyle = (tri: string) => ({ '--tc': teamColor(tri) }) as React.CSSProperties;

export function TeamLogo({ teamId, tri }: { teamId: number; tri: string }) {
  const [failed, setFailed] = useState(false);
  if (failed || !teamId) return <span className="logo logo-fallback" aria-hidden="true" style={fallbackStyle(tri)} />;
  return <img className="logo" src={`https://cdn.nba.com/logos/nba/${teamId}/global/L/logo.svg`} alt="" onError={() => setFailed(true)} />;
}

/**
 * RK-17: a team's logo in a table's Team cell, the same size as the games list's (18 px). Labelled with the team's
 * name. If the picture cannot load (or the team is unknown) it falls back to the team's colour block, same label.
 * The box is a span of fixed size with the picture inside (2026-12-16): an <img alt=""> that is broken or not yet
 * loaded can be drawn 0 × 0 by Chrome, which moved the game title on GitHub's runners; the box never changes size.
 */
export function TeamCellLogo({ tri, decorative = false }: { tri: string; decorative?: boolean }) {
  const [failed, setFailed] = useState(false);
  const team = TEAM_BY_TRI.get(tri);
  const show = !failed && !!team;
  return (
    <span
      className={`team-cell-logo${show ? '' : ' team-cell-fallback'}`}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': teamName(tri) })}
      style={show ? undefined : fallbackStyle(tri)}
    >
      {show && <img src={`https://cdn.nba.com/logos/nba/${team.id}/global/L/logo.svg`} alt="" loading="lazy" onError={() => setFailed(true)} />}
    </span>
  );
}
