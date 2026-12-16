// A small icon link on the score line (Games and Q4): the game in calendarkit (new tab). RK-40: private site only (it
// opens the owner's own gauntlet site).

import { calendarkitUrl } from '../app/gameLinks.ts';
import { IS_PRIVATE } from '../app/site.ts';
import type { Game } from '../domain/types.ts';

export function GameLinks({ g }: { g: Game }) {
  if (!IS_PRIVATE) return null;
  return (
    <span className="game-links">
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
