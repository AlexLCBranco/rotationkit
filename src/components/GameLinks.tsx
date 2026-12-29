// A small icon link on the score line (Games and Q4): the game in calendarkit (new tab). RK-40: private site only (it
// opens the owner's own gauntlet site).

import { boxScoreUrl, calendarkitUrl } from '../app/gameLinks.ts';
import { IS_PRIVATE } from '../app/site.ts';
import type { Game } from '../domain/types.ts';

export function GameLinks({ g }: { g: Game }) {
  if (!IS_PRIVATE) return null;
  return (
    <span className="game-links">
      {g.soFar === undefined && <BoxScoreButton date={g.date} away={g.away.tri} home={g.home.tri} />}
      <a className="icon-link" href={calendarkitUrl(g)} target="_blank" rel="noopener noreferrer" title="Open in calendarkit" aria-label="Open in calendarkit" data-testid="link-calendarkit">
        {/* calendar */}
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3.5" y="5" width="17" height="15" rx="2" />
          <path d="M3.5 9.5h17M8 3v4M16 3v4" />
          <rect x="7" y="12.5" width="3" height="3" rx="0.5" fill="currentColor" stroke="none" />
        </svg>
      </a>
    </span>
  );
}

/**
 * RK-41: the "Box score ↗" button of one played game (private site only): its box score on Hoops Junkie, new tab. The
 * same button everywhere a played game is shown; it never takes over its row's click (the date and the row keep
 * opening the rotation page here). `inList`: on a phone only the "↗" shows (rows stay one line); a long press shows
 * the tooltip (TapTips). `iconOnly`: the "↗" alone everywhere (the schedule pop-up's small squares). Left out of
 * copied pictures.
 */
export function BoxScoreButton({ date, away, home, inList = false, iconOnly = false }: { date: string; away: string; home: string; inList?: boolean; iconOnly?: boolean }) {
  if (!IS_PRIVATE) return null;
  const url = boxScoreUrl({ date, away, home });
  if (!url) return null;
  const tip = "Open this game's box score on Hoops Junkie (new tab)";
  return (
    <a
      className={`box-score${inList ? ' in-list' : ''}${iconOnly ? ' icon-only' : ''}`}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title={tip}
      aria-label={tip}
      data-testid="box-score"
      data-longpress-tip=""
      data-capture-exclude="true"
      draggable={false}
      onClick={(e) => e.stopPropagation()}
    >
      <span className="bs-label">Box score </span>↗
    </a>
  );
}
