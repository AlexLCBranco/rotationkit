// RK-37: the team page's chart and its "Games" squares side by side. The chart keeps the width it had when every page
// was 1,200 px wide (a wide window never stretches a quarter); the squares get their own column after a clear gap,
// with as many squares per line as the space beside the chart holds (one line on a wide window). On a phone the
// chart and squares keep their old layout (squares pinned on the right of the scrolling chart box).

import { timelineWidth } from './gameChart.ts';

/** Square size + gap (px), kept in step with `.sq` in styles.css. */
export const SQ_PITCH = 10;
/** Free pixels between the chart's last pixel and the first square (desktop). */
export const SQ_GAP = 12;
/** The chart box the timeline is sized for on a computer: the old 1,200 px page minus its 16 px sides. */
export const CHART_BOX_MAX = 1168;

/** Squares per line on a narrow box: up to 6 (desktop) or 5 (phone); longer samples wrap onto more lines. */
export const squaresPerLine = (games: number, phone: boolean) => Math.max(1, Math.min(games, phone ? 5 : 6));
/** Width of the squares column for `perLine` squares, with room for its "Games" heading. */
export const squaresColWidth = (perLine: number, phone: boolean) => Math.max(phone ? 40 : 52, perLine * SQ_PITCH + 6);
/** Width of the squares column at the narrow default (6 per line, phone 5). */
export const squaresWidth = (games: number, phone: boolean) => squaresColWidth(squaresPerLine(games, phone), phone);

export interface ChartLayout {
  /** Timeline width (px). */
  W: number;
  /** Squares per line. */
  perLine: number;
  /** Squares column width (px). */
  gpWidth: number;
  /** Space between the timeline and the squares column (px). */
  gap: number;
}

/**
 * `boxW`: the chart box's width; `left`: everything left of the timeline (names, MIN); `games`: squares per player.
 * `fit`: the timeline may go under its label minimum to keep chart + squares inside the box (the heat map, which
 * has no labels); without it a narrow box scrolls sideways instead.
 */
export function chartLayout(boxW: number, left: number, games: number, phone: boolean, fit = false): ChartLayout {
  if (phone) {
    const gpWidth = squaresWidth(games, true);
    return { W: timelineWidth(4, Math.max(0, boxW - left - gpWidth)), perLine: squaresPerLine(games, true), gpWidth, gap: 0 };
  }
  const room = Math.max(0, Math.min(boxW, CHART_BOX_MAX) - left - squaresWidth(games, false) - SQ_GAP);
  const W = fit && boxW > 0 ? Math.min(timelineWidth(4, room), Math.max(0, boxW - left - squaresWidth(games, false) - SQ_GAP)) : timelineWidth(4, room);
  const free = boxW - left - W - SQ_GAP;
  const perFit = Math.floor((free - 6) / SQ_PITCH);
  const perLine = Math.max(squaresPerLine(games, false), Math.min(games, perFit));
  return { W, perLine, gpWidth: squaresColWidth(perLine, false), gap: SQ_GAP };
}
