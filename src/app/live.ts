// RK-68 (private site only): the game being played, for the page that shows it. Nothing is asked on the public site, in
// the whiteboard's widgets, or for a game that is over or in our data.

import { useEffect, useState } from 'react';
import type { LiveAnswer } from '../domain/liveWords.ts';
import { onNow } from '../domain/liveWords.ts';
import { PLAYED_AFTER_MS } from '../domain/notLoaded.ts';
import type { GameIndexEntry, ScheduleEntry } from '../domain/types.ts';
import { refreshData } from './data.ts';
import { IN_KIT } from './kit.ts';
import { newMemory, NOTHING, startPoll, WAIT_MS, type LiveState, type Memory } from './livePoll.ts';
import { IS_PRIVATE } from './site.ts';

export const LIVE: boolean = IS_PRIVATE && !IN_KIT;

/** On now (its page shows it as it is played). Always false on the public site. */
export const isOn = (e: ScheduleEntry | undefined, loaded: ReadonlySet<string>): boolean => LIVE && !!e && onNow(e, loaded, Date.now());

/** On now, or starting within hours: the page waits for it. */
export const soonOrOn = (e: ScheduleEntry, loaded: ReadonlySet<string>): boolean =>
  LIVE && !!e.tip && (isOn(e, loaded) || onNow(e, loaded, Date.parse(e.tip))) && Date.now() > Date.parse(e.tip) - WAIT_MS && Date.now() <= Date.parse(e.tip) + PLAYED_AFTER_MS;

const memory = new Map<string, Memory>();

/** Asks once a minute while the tab is in view; null entry = nothing. */
export function useLive(entry: ScheduleEntry | null, season: string): LiveState {
  const id = entry?.id;
  const tip = entry?.tip;
  const [got, setGot] = useState<{ id: string; state: LiveState } | null>(null);
  useEffect(() => {
    if (!LIVE || !id || !tip) return;
    if (!memory.has(id)) memory.set(id, newMemory());
    const poll = startPoll(
      Date.parse(tip),
      {
        ask: async () => {
          const r = await fetch(`/api/live?game=${id}`, { cache: 'no-store' });
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          // (Vercel may hand out an answer some seconds old, and says how old)
          return { answer: (await r.json()) as LiveAnswer, at: Date.now() - Number(r.headers.get('Age') ?? 0) * 1000 };
        },
        isStored: async () => {
          const r = await fetch(`/data/${season}/index.json`, { cache: 'no-cache' });
          const has = r.ok && ((await r.json()) as GameIndexEntry[]).some((e) => e.id === id);
          if (has) refreshData();
          return has;
        },
        now: () => Date.now(),
        visible: () => document.visibilityState === 'visible',
        after: (ms, f) => {
          const t = setTimeout(f, ms);
          return () => clearTimeout(t);
        },
        changed: (state) => setGot({ id, state }),
      },
      memory.get(id),
    );
    document.addEventListener('visibilitychange', poll.wake);
    return () => {
      document.removeEventListener('visibilitychange', poll.wake);
      poll.stop();
    };
  }, [id, tip, season]);
  if (!id) return NOTHING;
  return got?.id === id ? got.state : (memory.get(id)?.state ?? NOTHING);
}
