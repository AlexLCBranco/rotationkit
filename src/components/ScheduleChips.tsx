import { usePhone } from '../app/phone.ts';
import { HINTS } from '../app/hints.ts';
import { ClickLine } from './Hints.tsx';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PAGE_LINK, POP_EVENTS, popRoot, sizePop } from '../app/kit.ts';
import { loadIndex } from '../app/data.ts';
import { format } from '../app/route.ts';
import { teamName } from '../app/teams.ts';
import { DEFAULT_FILTERS } from '../domain/patterns.ts';
import { seasonOf } from '../domain/season.ts';
import { HelpLink } from './HelpLink.tsx';
import { BoxScoreButton } from './GameLinks.tsx';
import { useLinkContext } from './Links.tsx';
import { TEAM_BY_TRI } from '../data/teams.ts';
import { isLongRest, mergedChip, mergedDays, mergedLabel, mergedTip, restLabel, type MergedThreeInFour, type ScheduleTags } from '../domain/scheduleTags.ts';
import { shortDate } from '../app/labels.ts';

/**
 * Compact schedule chips for one team's game: B2B 1 / B2B 2 / the merged 3-in-4 stretch ("4in6 · 2nd"), then days of
 * rest (muted; `rest="long"` = only "2d+", RK-46). `chips` = both kinds of chip; `b2b` / `stretch` pick one kind (the games list gives each its own column, RK-25).
 */
export function ScheduleChips({
  tags,
  chips = true,
  b2b = chips,
  stretch = chips,
  rest: restMode = true,
}: {
  tags: ScheduleTags | undefined;
  chips?: boolean;
  b2b?: boolean;
  stretch?: boolean;
  rest?: boolean | 'long';
}) {
  if (!tags) return null;
  const showRest = restMode === 'long' ? isLongRest(tags.restDays) : restMode;
  if (!showRest && !(b2b && (tags.b2b1 || tags.b2b2)) && !(stretch && tags.merged)) return null;
  const rest = restLabel(tags.restDays);
  return (
    <span className="sched-chips">
      {b2b && tags.b2b1 && (
        <span className="chip-tag b2b1" title="First night of a back-to-back: plays again the next day" data-testid="tag-b2b1">
          B2B 1
        </span>
      )}
      {b2b && tags.b2b2 && (
        <span className="chip-tag b2b2" title="Second night of a back-to-back: played the day before" data-testid="tag-b2b2">
          B2B 2
        </span>
      )}
      {stretch && tags.merged && <StretchChip m={tags.merged} sets={tags.threeInFour.length} />}
      {showRest && (
        <span className="rest-days" title={rest ? 'Days of rest before this game' : 'First game of the season'} data-testid="tag-rest">
          {rest ?? 'opener'}
        </span>
      )}
    </span>
  );
}

/** How long the pop-up stays after the pointer leaves the chip, so the pointer can reach a game square (calendarkit's STRIP_CLOSE_MS). */
export const STRIP_CLOSE_MS = 180;

const logoUrl = (tri: string) => {
  const id = TEAM_BY_TRI.get(tri)?.id;
  return id ? `https://cdn.nba.com/logos/nba/${id}/global/L/logo.svg` : undefined;
};

/**
 * The merged 3-in-4 chip ("4in6 · 2nd", calendarkit's Fatigue chip) with calendarkit's hover / focus pop-up: the
 * stretch in words, then one square per day — a game day with the opponent's logo and "vs LAL" / "@ DEN" (RK-15: a
 * game that is in our data links to its rotation page here, this team first; a game not played yet or not in our data
 * is a plain square), a rest day empty with a dashed edge, tonight ringed — the day of the month under each.
 * RK-19 (same as calendarkit CK-78): a game already played is green if this team won it, red if it lost it.
 */
function StretchChip({ m, sets }: { m: MergedThreeInFour; sets: number }) {
  const chip = useRef<HTMLSpanElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const closer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const phone = usePhone();
  const [open, setOpen] = useState(false);
  const keep = () => clearTimeout(closer.current);
  const later = () => {
    keep();
    closer.current = setTimeout(() => setOpen(false), STRIP_CLOSE_MS);
  };
  const show = () => (keep(), setOpen(true));
  const text = `${mergedChip(m)}: ${mergedTip(m)}`;
  // RK-56: a click on the chip is a click on its row
  const rowClick = HINTS && open && !phone ? chip.current?.closest('[data-click]')?.getAttribute('data-click') : null;
  useLayoutEffect(() => {
    const el = pop.current;
    const c = chip.current;
    if (!open || !el || !c) return;
    const r = c.getBoundingClientRect();
    const { width: w, height: h } = sizePop(el, c);
    el.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - w / 2, document.documentElement.clientWidth - w - 8))}px`;
    const above = r.top - h - 6;
    el.style.top = `${above >= 4 ? above : r.bottom + 6}px`;
  });
  useEffect(() => {
    if (!open) return;
    const onScroll = () => (keep(), setOpen(false));
    window.addEventListener('scroll', onScroll, true);
    return () => (window.removeEventListener('scroll', onScroll, true), keep());
  }, [open]);
  const days = mergedDays(m);
  // Which of the stretch's games are in our data (the season's index: already loaded by the page, memoized).
  const season = seasonOf(m.games[0]!.id);
  // Only once the pop-up opens (a games list has dozens of chips: nothing to do for a closed one).
  // id → final score (home, away) of each game in our data.
  const [inData, setInData] = useState<Map<string, { home: string; hs: number; as: number }>>(() => new Map());
  useEffect(() => {
    if (!open) return;
    let live = true;
    void loadIndex(season).then((ix) => live && setInData(new Map(ix.map((e) => [e.id, { home: e.home, hs: e.hs, as: e.as }]))), () => undefined);
    return () => void (live = false);
  }, [open, season]);
  const filters = useLinkContext()?.filters ?? DEFAULT_FILTERS;
  return (
    <>
      <span
        ref={chip}
        className={`chip-tif tif-pos-${Math.min(3, m.position)}`}
        {...(HINTS ? { 'data-own-pop': '' } : {})}
        data-testid="tag-3in4"
        data-position={m.position}
        data-stretch={`${mergedLabel(m)}/${m.position}`}
        data-sets={sets}
        aria-label={text}
        tabIndex={0}
        onMouseEnter={show}
        onMouseLeave={later}
        onFocus={show}
        onBlur={(e) => {
          // a tap on a game square inside the pop-up moves the focus there: let the link open first
          if (pop.current?.contains(e.relatedTarget as Node | null)) return later();
          keep();
          setOpen(false);
        }}
      >
        {mergedChip(m)}
      </span>
      {open &&
        createPortal(
          <div ref={pop} className="tif-pop" {...POP_EVENTS} role="tooltip" data-testid="tif-pop" onMouseEnter={keep} onMouseLeave={later}>
            {text}
            <div className="tif-days" data-testid="tip-days">
              {days.map(({ date, kind, game }, i) => {
                const day = Number(date.slice(8, 10));
                const logo = game && logoUrl(game.opp);
                return (
                  <span key={date} className={`tif-day tif-${kind}`} data-date={date} data-kind={kind} data-testid="tip-day">
                    {game ? (
                      (() => {
                        const us = game.opp === game.home ? game.away : game.home;
                        const played = inData.get(game.id);
                        const [ours, theirs] = played ? (played.home === us ? [played.hs, played.as] : [played.as, played.hs]) : [0, 0];
                        const result = played ? (ours > theirs ? 'win' : 'loss') : undefined;
                        const words = `${teamName(us)} ${game.at === '@' ? 'at' : 'vs'} ${teamName(game.opp)}${played ? `. ${result === 'win' ? 'Won' : 'Lost'} ${ours}–${theirs}` : ''}`;
                        const inner = (
                          <>
                            {logo && <img src={logo} alt="" width={16} height={16} onError={(e) => (e.currentTarget.style.display = 'none')} />}
                            <span className="tif-match">
                              {game.at} {game.opp}
                            </span>
                          </>
                        );
                        return played ? (
                          <a
                            className={`tif-sq tif-${result}`}
                            {...PAGE_LINK}
                            data-result={result}
                            href={format({ view: 'game', game: game.id, team: us, season: seasonOf(game.id), filters })}
                            title={`${words}. Open this game's rotations`}
                            aria-label={`${words}. Open this game's rotations`}
                            data-testid="tip-game"
                            data-id={game.id}
                            // the pop-up belongs to a games-list row: the click opens this game, not the row's
                            onClick={(e) => e.stopPropagation()}
                          >
                            {inner}
                          </a>
                        ) : (
                          <span className="tif-sq" title={`${words}. Not played yet, or not in our data yet`} aria-label={`${words}. Not played yet, or not in our data yet`} data-testid="tip-game" data-id={game.id}>
                            {inner}
                          </span>
                        );
                      })()
                    ) : (
                      <i className="tif-sq" aria-label="rest day" />
                    )}
                    <span className="tif-num">{i === 0 || day === 1 ? shortDate(date) : day}</span>
                    {/* RK-41 (private site): a played game's box score */}
                    {game && inData.has(game.id) && <BoxScoreButton iconOnly date={game.date} away={game.away} home={game.home} />}
                  </span>
                );
              })}
            </div>
            {rowClick && <ClickLine does={rowClick} />}
          </div>,
          popRoot(),
        )}
    </>
  );
}

export function ScheduleLegend({ help = true }: { help?: boolean }) {
  return (
    <div className="sched-legend" data-testid="tag-legend">
      <span>
        <span className="chip-tag b2b1">B2B 1</span> plays again next day
      </span>
      <span>
        <span className="chip-tag b2b2">B2B 2</span> played the day before
      </span>
      <span>
        <span className="chip-tif tif-pos-2">3in4 · 2nd</span> busy stretch: 3 games in 4 days, tonight the 2nd
      </span>
      <span>
        <span className="rest-days">0d 1d 2d+</span> days of rest
      </span>
      {help && <HelpLink section="schedule" />}
    </div>
  );
}
