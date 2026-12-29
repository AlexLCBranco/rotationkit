// ?game=<NBA gameId>: open that game's chart if we have data for it, otherwise say so clearly.

import { useEffect } from 'react';
import { loadIndex, loadSchedule } from '../app/data.ts';
import { useAsync } from '../app/hooks.ts';
import { longDate } from '../app/labels.ts';
import { missingGames } from '../app/notLoaded.ts';
import { isOn } from '../app/live.ts';
import { NOT_LOADED } from '../domain/notLoaded.ts';
import type { Nav } from '../app/route.ts';
import { teamName } from '../app/teams.ts';
import { SITE_NAME } from '../app/site.ts';
import { DEFAULT_FILTERS } from '../domain/patterns.ts';
import { seasonOf } from '../domain/season.ts';
import type { ScheduleEntry } from '../domain/types.ts';

type Resolution = { found: true; season: string } | { found: false; entry?: ScheduleEntry };

async function resolve(id: string, seasons: string[]): Promise<Resolution> {
  if (!/^\d{10}$/.test(id)) return { found: false };
  const season = seasonOf(id);
  if (!seasons.includes(season)) return { found: false };
  const index = await loadIndex(season);
  if (index.some((e) => e.id === id)) return { found: true, season };
  const entry = (await loadSchedule(season).catch(() => [])).find((e) => e.id === id);
  if (isOn(entry, new Set())) return { found: true, season }; // RK-68: its page shows it as it is played
  return entry ? { found: false, entry } : { found: false };
}

/** Why a game on the schedule has no rotation chart (yet), in one sentence. Also the whiteboard's game widget (RK-48). */
export const whyNoData = (entry: ScheduleEntry): string =>
  missingGames([entry], new Set()).length
    ? `${NOT_LOADED}.`
    : entry.status === 'final'
      ? 'The game is final; its rotation data has not been added yet.'
      : entry.status === 'live'
        ? 'The game is in progress. Rotation data is added after it ends.'
        : 'The game has not been played yet.';

export function DeepLink({ id, seasons, nav }: { id: string; seasons: string[]; nav: Nav }) {
  const r = useAsync(() => resolve(id, seasons), [id]);
  useEffect(() => {
    if (r.status === 'ok' && r.value.found) {
      // The address becomes the game's own (/game/<id>) and the chart shows; the back button then leads into the app.
      nav({ view: 'game', game: id, team: null, season: r.value.season, filters: DEFAULT_FILTERS }, { replace: true });
    }
  }, [r, id, nav]);

  if (r.status === 'loading' || (r.status === 'ok' && r.value.found)) return <div className="page muted">Loading game {id}…</div>;
  const entry = r.status === 'ok' && !r.value.found ? r.value.entry : undefined;
  const team = (tri: string) => (tri ? teamName(tri) : 'TBD');
  return (
    <div className="page">
      <div className="unavailable" data-testid="deeplink-unavailable">
        <h1>Rotation data not available for this game yet</h1>
        {entry ? (
          <p data-testid="deeplink-matchup">
            {team(entry.away)} @ {team(entry.home)} · {longDate(entry.date)}
            {entry.label ? <span className="muted"> · {entry.label}</span> : null}
            <br />
            <span className="muted">
              {whyNoData(entry)}
            </span>
          </p>
        ) : (
          <p className="muted">
            {/^\d{10}$/.test(id) ? `We have no game ${id} in our data.` : `“${id}” is not an NBA game ID (expected 10 digits, e.g. 0022600123).`}
          </p>
        )}
        <p>
          <a href="/">Open {SITE_NAME}</a>
        </p>
      </div>
    </div>
  );
}
