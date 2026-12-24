// RK-47 (private site only): the played games that have no data yet, now. Always none on the public site.

import { playedNotLoaded } from '../domain/notLoaded.ts';
import type { ScheduleEntry } from '../domain/types.ts';
import { IS_PRIVATE } from './site.ts';

export function missingGames(schedule: readonly ScheduleEntry[] | null, loaded: ReadonlySet<string>, team?: string): ScheduleEntry[] {
  if (!IS_PRIVATE || !schedule) return [];
  return playedNotLoaded(schedule, loaded, Date.now()).filter((e) => !team || e.home === team || e.away === team);
}
