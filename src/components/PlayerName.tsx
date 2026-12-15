// RK-29: one way to write a player in every chart and table of a page. Computer: photo + full name. Phone: photo +
// last name (the page's short name; two lines when long).

import { usePhone } from '../app/phone.ts';
import { Headshot } from './Headshot.tsx';
import { PlayerLink } from './Links.tsx';

export function PlayerName({ id, name, short, team, season, className = '' }: { id: number; name: string; short: string; team: string; season: string; className?: string }) {
  const phone = usePhone();
  return (
    <span className="pn" data-testid="player-name" data-player={id}>
      <Headshot id={id} name={name} />
      <PlayerLink id={id} team={team} season={season} className={`pn-name${className ? ` ${className}` : ''}`}>
        {phone ? short : name}
      </PlayerLink>
    </span>
  );
}
