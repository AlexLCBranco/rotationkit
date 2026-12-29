// RK-68 (private site only): the line that says a game is being played, and how fresh what stands on the page is.

import { useEffect, useState } from 'react';
import { LIVE_HOW } from '../app/explain.ts';
import type { LiveState } from '../app/livePoll.ts';
import { agoWords, soFarClock } from '../domain/liveWords.ts';
import { TipQ } from './HelpLink.tsx';

const TICK_MS = 5_000;

export function LiveLine({ live }: { live: LiveState }) {
  const { answer, at, failed } = live;
  const on = answer?.state === 'live' && !failed;
  const [, tick] = useState(0);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => tick((n) => n + 1), TICK_MS);
    return () => clearInterval(t);
  }, [on]);
  if (!answer || answer.state === 'soon') return null;
  const clock = soFarClock(answer.game.soFar ?? 0);
  return (
    <span className={`live-line${on ? ' on' : ''}`} data-testid="live-line" data-state={answer.state === 'final' ? 'final' : on ? 'live' : 'stopped'}>
      {answer.state === 'final' ? (
        'final, full data in up to an hour'
      ) : failed ? (
        `live data stopped at ${clock}`
      ) : (
        <>
          <strong>LIVE</strong> · {clock} · {agoWords(Date.now() - at)}
        </>
      )}{' '}
      <TipQ text={LIVE_HOW} testId="live-note" />
    </span>
  );
}

/** In place of a chart that is not there yet. */
export const liveWait = (live: LiveState, tip: string | undefined): string =>
  live.failed
    ? 'The live data does not answer right now. This page tries again every minute.'
    : tip && Date.now() < Date.parse(tip)
      ? 'This game has not started yet. It shows here by itself once it starts.'
      : live.answer
        ? 'This game is about to start. It shows here by itself after the first play.'
        : 'Loading…';
