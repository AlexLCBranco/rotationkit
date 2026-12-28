// RK-21: one small square per game of the sample, newest first: filled = played, hollow = did not play,
// crossed = out, faint dash = not with the team then. Hover (mouse) or tap (touch) shows date, opponent and what
// happened; a mouse click opens the game, on touch a second tap on the same square does.

import { HINTS, OPEN_CHART } from '../app/hints.ts';
import { SQUARES } from '../app/explain.ts';
import { TipQ } from './HelpLink.tsx';
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTapOutside } from '../app/phone.ts';
import type { Route } from '../app/route.ts';
import type { Filters } from '../domain/patterns.ts';
import { SQ_PITCH } from '../domain/chartLayout.ts';
import { markTitle, STATUS_WORDS, type GameMark, type MissedTag } from '../domain/missedGames.ts';

interface Props {
  marks: GameMark[];
  team: string;
  season: string;
  filters: Filters;
  nav: (r: Route) => void;
  /** Squares per line (they wrap); none = one line. */
  perLine?: number;
}

export function GameSquares({ marks, team, season, filters, nav, perLine }: Props) {
  const pointer = useRef<string>('mouse');
  // Touch: the square tapped once (its text is open in the pop-up); a second tap on it opens the game.
  const [armed, setArmed] = useState<{ id: string; el: Element; text: string } | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  useTapOutside(!!armed, () => [tipRef.current, armed?.el], () => setArmed(null));
  useLayoutEffect(() => {
    const b = tipRef.current;
    if (!b || !armed) return;
    // (positioned next to the tapped square)
    const r = armed.el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    b.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - b.offsetWidth / 2, vw - b.offsetWidth - 8))}px`;
    const above = r.top - b.offsetHeight - 6;
    b.style.top = `${above >= 4 ? above : r.bottom + 6}px`;
    b.style.visibility = 'visible';
  });
  const played = marks.filter((m) => m.status === 'played').length;
  const counted = marks.filter((m) => m.status !== 'not-with-team').length;
  const route = (id: string): Route => ({ view: 'game', game: id, team, season, filters });
  // One set of handlers for the whole row (a season can mean 80 squares per player): the square is the event target.
  const squareOf = (t: EventTarget) => (t as Element).closest?.('.sq[data-game]') as HTMLElement | null;
  return (
    <span
      className="sq-row"
      data-testid="game-squares"
      aria-label={`Played ${played} of ${counted} games`}
      style={perLine ? { maxWidth: perLine * SQ_PITCH } : undefined}
      onPointerUp={(e) => (pointer.current = e.pointerType)}
      onClick={(e) => {
        const el = squareOf(e.target);
        if (!el) return;
        e.stopPropagation();
        const id = el.dataset.game!;
        if (pointer.current !== 'mouse' && armed?.id !== id) return setArmed({ id, el, text: el.title });
        setArmed(null);
        nav(route(id));
      }}
      onKeyDown={(e) => {
        const el = squareOf(e.target);
        if (el && e.key === 'Enter') nav(route(el.dataset.game!));
      }}
    >
      {marks.map((m) => (
        <span
          key={m.game.id}
          className={`sq sq-${m.status}`}
          role="link"
          tabIndex={0}
          title={markTitle(m)}
          data-click={HINTS ? OPEN_CHART : undefined}
          data-testid="game-square"
          data-status={m.status}
          data-game={m.game.id}
          data-date={m.game.date}
        />
      ))}
      {armed &&
        createPortal(
          <div ref={tipRef} className="tap-tip" role="tooltip" data-testid="square-tip" style={{ visibility: 'hidden' }}>
            {armed.text}
            <br />
            <span className="muted">Tap again to open the game.</span>
          </div>,
          document.body,
        )}
    </span>
  );
}

export { SQ_PITCH, squaresPerLine, squaresWidth } from '../domain/chartLayout.ts';

/** "out last 2" / "back 1 game" next to a player's name; nothing when he played them all. */
export function MissedBadge({ tag }: { tag: MissedTag | null }) {
  if (!tag) return null;
  return (
    <span className={`miss-tag miss-${tag.kind}`} title={tag.title} data-testid="missed-tag" data-kind={tag.kind}>
      {tag.text}
    </span>
  );
}

/** The legend's words for the squares (one line, plain words). */
export function SquaresLegend({ tidy = false }: { /** RK-62: the words behind a "?". */ tidy?: boolean }) {
  return (
    <span className="sq-legend" data-testid="squares-legend">
      <span>
        <i className="sq sq-played" /> {STATUS_WORDS.played}
      </span>
      <span>
        <i className="sq sq-dnp" /> {STATUS_WORDS.dnp}
      </span>
      <span>
        <i className="sq sq-out" /> {STATUS_WORDS.out}
      </span>
      {tidy ? <TipQ text={SQUARES} testId="squares-note" /> : <span className="muted">· {SQUARES}</span>}
    </span>
  );
}
