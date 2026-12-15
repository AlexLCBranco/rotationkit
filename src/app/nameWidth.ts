// RK-28: no player name is cut with "…". On a computer the name column of the game chart and of Averages' charts is
// as wide as the longest name on that page needs (never narrower than the old 230 px); on a phone names wrap instead.

const FONT_FAMILY = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
let ctx: CanvasRenderingContext2D | null | undefined;

/** Width in px of `text` drawn in the site's font (bold 15 px by default); a rough estimate where there is no canvas. */
export function textWidth(text: string, font = `600 15px ${FONT_FAMILY}`): number {
  if (ctx === undefined) ctx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  if (!ctx) return text.length * 9;
  ctx.font = font;
  return ctx.measureText(text).width;
}

/** The old fixed width of the name column on a computer. */
export const NAME_COL_MIN = 230;
/** Everything in the column besides the name: left pad 4, photo 26, gap 8, gap 8, MIN 44, right pad 12, + 4 to spare. */
const AROUND_NAME = 4 + 26 + 8 + 8 + 44 + 12 + 4;

/** Desktop name column width (px) that fits every name whole. */
export function nameColWidth(names: Iterable<string>, fontPx = 15): number {
  let w = 0;
  for (const n of names) w = Math.max(w, textWidth(n, `600 ${fontPx}px ${FONT_FAMILY}`));
  return Math.max(NAME_COL_MIN, Math.ceil(w + AROUND_NAME));
}
