// RK-36: "Copy as image", ported from calendarkit (src/components/copyAsImage.ts, itself from Boardkit), with
// footykit's blank picture for a logo that can't load. html-to-image renders the element at pixelRatio 4, so a paste
// into the gauntlet's whiteboard stays sharp when it's scaled up; every copy is laid over the site's dark background.
// rotationkit additions (bottom of the file): the copy's title line, and the unclipping of scroll boxes, so a copy
// is never cut on the right or at the bottom.

import { toSvg } from 'html-to-image';

/**
 * Browsers cap canvas size (Chrome: 16384 px on a side), and a blank or failed export is the result of exceeding
 * it — so a big export lowers its own pixel density rather than fail.
 */
export const MAX_CANVAS_SIDE = 16000;

/** A transparent 1 × 1 GIF: what a copy draws for a picture it couldn't load. */
export const BLANK_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/** Pixel density of every copy. */
export const COPY_PIXEL_RATIO = 4;

export interface RenderOptions {
  /** Preferred pixel density; lowered automatically if the node is huge. */
  readonly pixelRatio: number;
  /** Renders the clone at this CSS zoom, e.g. `1` to ignore a zoomed ancestor's view. */
  readonly zoom?: number;
  /** Fills the background, for formats (JPEG) that have no transparency. */
  readonly backgroundColor?: string;
}

/** The pixel ratio actually used for a node of this size: `preferred`, unless the canvas would exceed the cap. */
export const capturePixelRatio = (width: number, height: number, preferred: number) => Math.min(preferred, MAX_CANVAS_SIDE / Math.max(width, height, 1));

/** Elements tagged `data-capture-exclude="true"` (copy buttons) are left out of the image. */
/**
 * Turns transitions off in `node` and everything in it, so the copy reads the plain look at once, and marks it
 * `rk-capturing` (no link styling in images); returns the undo (transitions on again).
 */
export function suspendForCapture(node: HTMLElement): () => void {
  const all = [node, ...node.querySelectorAll<HTMLElement>('*')];
  const transitions = all.map((e) => e.style.transition);
  all.forEach((e) => (e.style.transition = 'none'));
  // images never show link styling (CSS under .rk-capturing)
  node.classList.add('rk-capturing');
  return () => {
    node.classList.remove('rk-capturing');
    void node.offsetWidth; // apply before the transitions come back
    all.forEach((e, i) => (e.style.transition = transitions[i]!));
  };
}

export const keepInCapture = (node: Node) => !(node instanceof HTMLElement && node.dataset.captureExclude === 'true');

/**
 * Computed properties a copy never needs. html-to-image writes every computed property (~480 in Chrome) into
 * each clone's inline style, and the browser then parses all of it again to draw the SVG — that is most of a copy's
 * time (full Team List: ~5 s, 85 % of it drawing a 19 MB SVG). Left out: the logical duplicates of physical properties
 * (the widget is horizontal, left to right, so `inline-size` = `width`, `margin-inline-start` = `margin-left`, …) and
 * what can't change a still image (animation, transitions, scroll snapping/margins, anchoring, pointer/caret/selection,
 * paging, multi-column rules, ruby, math). Kept although it looks irrelevant: `overscroll-behavior-x/y` (leaving it out
 * changed ~500 pixel channels of a League List image). Images are pixel-identical with and without the rest (checked on
 * the six whole-view kinds, test-output/m6/copydiff.mjs).
 */
export const CAPTURE_SKIP_STYLE =
  /^(?:(?:border|margin|padding|inset|overflow|overscroll-behavior|scroll-margin|scroll-padding|contain-intrinsic|max|min)-(?:block|inline)|(?:block|inline)-size$|border-(?:start|end)-(?:start|end)-radius$|corner-(?:start|end)-(?:start|end)-shape$|animation|transition|scroll-|view-transition|view-timeline|timeline|anchor-|position-(?:anchor|area|try|visibility)|interest-|trigger-|caret|cursor$|pointer-events$|touch-action$|user-select$|resize$|speak$|orphans$|widows$|break-|app-region$|window-drag$|interactivity$|reading-|field-sizing$|overflow-anchor$|scrollbar-|will-change$|print-color-adjust$|column-rule|row-rule|rule-overlap$|ruby-|math-|-webkit-(?:user-|tap-highlight|locale$|rtl-ordering$|line-break$|text-security$))/;

let captureStyle: string[] | undefined;
/** The computed properties every clone gets: the browser's list minus CAPTURE_SKIP_STYLE (worked out once). */
export const captureStyleProperties = () => (captureStyle ??= [...getComputedStyle(document.documentElement)].filter((p) => !CAPTURE_SKIP_STYLE.test(p)));

/**
 * Rasterises `node` onto a canvas. Every element tagged `data-capture-exclude="true"` is skipped, so the image is
 * the content only, not its interactive chrome. Throws on failure; callers own the user-facing state.
 */
export async function renderToCanvas(node: HTMLElement, options: RenderOptions): Promise<HTMLCanvasElement> {
  // A node inside a zoomed ancestor (the desktop League List) is copied as big as it is on screen: the clone
  // gets the node's whole zoom (`currentCSSZoom`: its own × its ancestors'), and the image that many times its layout
  // size (clientWidth etc. don't include the zoom). An explicit `zoom` option keeps its old meaning.
  const zoom = options.zoom ?? onScreenZoom(node);
  const scale = options.zoom === undefined ? zoom : 1;
  const pixelRatio = capturePixelRatio(node.scrollWidth * scale, node.scrollHeight * scale, options.pixelRatio);
  const restore = slackWrappingRows(node);
  const unsuspend = suspendForCapture(node);
  try {
    // html-to-image's toCanvas, except loading the image (loadImage): the node's size as it measures it, its SVG, drawn
    // at the pixel ratio
    const px = (p: string) => parseFloat(getComputedStyle(node).getPropertyValue(p)) || 0;
    // zoomed: the on-screen box (sub-pixel; clientWidth rounds), and the clone keeps its layout size — html-to-image
    // would otherwise give the clone the image's width as its own CSS width, under the zoom
    const box = scale !== 1 ? node.getBoundingClientRect() : undefined;
    const width = box ? box.width : node.clientWidth + px('border-left-width') + px('border-right-width');
    const height = box ? box.height : node.clientHeight + px('border-top-width') + px('border-bottom-width');
    const svg = await toSvg(node, {
      width,
      height,
      filter: keepInCapture,
      includeStyleProperties: captureStyleProperties(),
      // a picture that can't be fetched (a crest ESPN has none for: 404) is left blank instead of failing the whole copy
      imagePlaceholder: BLANK_IMAGE,
      onImageErrorHandler: () => undefined,
      ...(box ? { style: { zoom: String(zoom), width: `${box.width / zoom}px`, height: `${box.height / zoom}px` } } : options.zoom !== undefined ? { style: { zoom: String(options.zoom) } } : {}),
    });
    const img = await loadImage(svg);
    const canvas = document.createElement('canvas');
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no 2d context');
    if (options.backgroundColor !== undefined) {
      ctx.fillStyle = options.backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    unsuspend();
    restore();
  }
}

/** The node's zoom on screen (its own CSS zoom × its ancestors'); 1 where the browser doesn't tell. */
export const onScreenZoom = (node: HTMLElement) => (node as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom ?? 1;

/**
 * Loads the copy's SVG as an image. html-to-image's own loader waits on `img.decode()` and has no handler for its
 * rejection, so when Chrome rejects the decode of a very large SVG (seen on CI: a full Team List, ~13 MB) the copy
 * never finished and the button stayed idle forever. Here a rejected decode is only a missed head start: the
 * image has loaded, and drawImage decodes it. A load error rejects (the button shows "!").
 */
export function loadImage(url: string, ImageCtor: new () => HTMLImageElement = Image): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new ImageCtor();
    img.onload = () => {
      img
        .decode()
        .catch(() => undefined)
        .then(() => requestAnimationFrame(() => resolve(img)));
    };
    img.onerror = () => reject(new Error('the copy\'s image did not load'));
    img.decoding = 'async';
    img.src = url;
  });
}

/** Extra width (CSS px) a wrapping flex row gets while it's cloned. */
export const WRAP_SLACK = 0.1;

/**
 * html-to-image gives every clone its element's computed width as a string, rounded to a few decimals. A wrapping
 * flex row whose items exactly fill it can then come out a hair too narrow and wrap in the image (seen: a TV badge
 * dropped below its game row, clipped). Each wrapping flex row inside `node` gets WRAP_SLACK more width while it is
 * cloned; returns the undo. (`node` itself is left alone: its size is the image's size.)
 */
export function slackWrappingRows(node: HTMLElement): () => void {
  const rows = [...node.querySelectorAll<HTMLElement>('*')].filter((el) => {
    const cs = getComputedStyle(el);
    return cs.flexWrap === 'wrap' && cs.display.includes('flex');
  });
  const widths = rows.map((el) => [el.style.width, parseFloat(getComputedStyle(el).width)] as const); // read all, then write
  rows.forEach((el, i) => (el.style.width = `${widths[i]![1] + WRAP_SLACK}px`));
  return () => rows.forEach((el, i) => (el.style.width = widths[i]![0]));
}

/** Text entries put on the clipboard beside the PNG (format → text), e.g. the picture's day for the gauntlet (calendarkit CK-76). */
export type ClipboardExtras = Record<string, string>;

/**
 * Rasterises `node` and puts the PNG on the clipboard. `finish`, if given, gets the captured canvas first and
 * returns the one to copy (here: the dark background behind it). `extras` go in the same clipboard item; a browser
 * that refuses one of them still gets the picture alone (never a failed copy).
 */
export async function copyAsImage(node: HTMLElement, options: RenderOptions, finish?: (captured: HTMLCanvasElement) => Promise<HTMLCanvasElement> | HTMLCanvasElement, extras?: ClipboardExtras): Promise<HTMLCanvasElement> {
  const captured = await renderToCanvas(node, options);
  const canvas = finish ? await finish(captured) : captured;
  const blob = await canvasToBlob(canvas, 'image/png');
  await writePng(blob, extras);
  return canvas;
}

/** `png` (and `extras`, if the browser takes them) to the clipboard (calendarkit's writePng). */
export async function writePng(png: Blob, extras?: ClipboardExtras): Promise<void> {
  const entries = Object.entries(extras ?? {});
  if (entries.length) {
    try {
      const item = new ClipboardItem({ [png.type]: png, ...Object.fromEntries(entries.map(([type, text]) => [type, new Blob([text], { type: type.replace(/^web /, '') })])) });
      await navigator.clipboard.write([item]);
      return;
    } catch {
      // an unknown format (an older browser, no web custom formats): the picture alone, below
    }
  }
  await navigator.clipboard.write([new ClipboardItem({ [png.type]: png })]);
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('canvas.toBlob returned null'))), type, quality);
  });
}

/** `captured` laid over a solid fill: rounded corners and gaps get the app's background instead of transparency. */
export function withBackground(captured: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = captured.width;
  out.height = captured.height;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('no 2d context');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(captured, 0, 0);
  return out;
}

/** The site's background (`--bg`), as seen from `node`. */
export const appBackground = (node: HTMLElement) => getComputedStyle(node).getPropertyValue('--bg').trim() || '#181818';

/** What every copy button does: `node` at pixelRatio 4 on the dark background, to the clipboard (calendarkit's
 *  copyElement). rotationkit: `title` is drawn as the picture's first line, and scroll boxes are opened up first. */
export async function copyElement(node: HTMLElement, opts: { title?: string; extras?: ClipboardExtras } = {}): Promise<HTMLCanvasElement> {
  const undo = [unclip(node), ...(opts.title ? [addTitle(node, opts.title)] : [])];
  try {
    return await copyAsImage(node, { pixelRatio: COPY_PIXEL_RATIO, zoom: 1 }, (c) => withBackground(c, appBackground(node)), opts.extras);
  } finally {
    undo.reverse().forEach((f) => f());
  }
}

/** The browser can put a picture on the clipboard (phones without it get no copy buttons). */
export const canCopyImages = () => typeof ClipboardItem !== 'undefined' && typeof navigator !== 'undefined' && typeof navigator.clipboard?.write === 'function';

/** The picture's size in pixels for a node's full box (CSS px, scroll size included, so nothing is cut). */
export function pictureSize(box: { width: number; height: number; scrollWidth: number; scrollHeight: number }, preferred = COPY_PIXEL_RATIO) {
  const width = Math.max(box.width, box.scrollWidth);
  const height = Math.max(box.height, box.scrollHeight);
  const ratio = capturePixelRatio(width, height, preferred);
  return { width: Math.round(width * ratio), height: Math.round(height * ratio), ratio };
}

/**
 * Opens up `node` and every scroll box in it (overflow visible, `node` as wide as its content), so the copy
 * holds all of it even when the page or the chart scrolls sideways on screen; returns the undo.
 */
export function unclip(node: HTMLElement): () => void {
  const boxes = [node, ...node.querySelectorAll<HTMLElement>('*')].filter((el) => {
    const cs = getComputedStyle(el);
    // scroll boxes only: a cut name (ellipsis, overflow hidden) stays cut, as on screen
    return /auto|scroll/.test(cs.overflowX + cs.overflowY);
  });
  const width = Math.max(node.scrollWidth, node.clientWidth);
  const before = [...new Set([node, ...boxes])].map((el) => [el, el.getAttribute('style')] as const);
  for (const el of boxes) el.style.overflow = 'visible';
  node.style.width = `${width}px`;
  node.style.maxWidth = 'none';
  return () => before.forEach(([el, s]) => (s === null ? el.removeAttribute('style') : el.setAttribute('style', s)));
}

/** Puts `text` as the first line of `node` (only while it is copied); returns the undo. */
export function addTitle(node: HTMLElement, text: string): () => void {
  const el = document.createElement('div');
  el.className = 'copy-title';
  el.textContent = text;
  node.insertBefore(el, node.firstChild);
  return () => el.remove();
}
