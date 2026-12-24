// RK-48: the whiteboard's widget kit: its manifest and size, its styles staying inside it, the headers that let the
// whiteboard (and nobody else) read it, and each widget drawn the same as the site's own page from the same data.

import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import postcss from 'postcss';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { buildRotakit, classUsed, scopeCss, type Manifest } from '../scripts/build-rotakit.ts';
import { hostHeaders } from '../scripts/lib/hostHeaders.ts';
import { generatedFile } from '../scripts/lib/generated.ts';
import { originOf } from '../src/app/kit.ts';
import { SITE_URL } from '../src/app/site.ts';
import type { Async } from '../src/app/hooks.ts';
import { DEFAULT_FILTERS, type Filters } from '../src/domain/patterns.ts';

describe('the kit files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rotakit-'));
  let m: Manifest;
  const text = (path: string) => readFileSync(join(dir, path.replace('/rotakit/', '')), 'utf8');
  beforeAll(async () => void (m = await buildRotakit(dir)), 60_000);
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('manifest.json: api, version, one js and one css file named by their content', () => {
    expect(JSON.parse(text('manifest.json'))).toEqual(m);
    expect(Object.keys(m)).toEqual(['api', 'version', 'js', 'css']);
    expect(m.api).toBe(1);
    expect(m.version).toBe((JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version);
    expect(m.js).toMatch(/^\/rotakit\/rotakit-[0-9a-f]{10}\.js$/);
    expect(m.css).toMatch(/^\/rotakit\/rotakit-[0-9a-f]{10}\.css$/);
    expect(readdirSync(dir).sort()).toEqual([m.css, m.js, 'manifest.json'].map((f) => f.replace('/rotakit/', '')).sort());
  });
  it('small: at most 150 KB of js and 40 KB of css (45 and 10 KB on the wire)', () => {
    const size = (f: string) => [statSync(join(dir, f.replace('/rotakit/', ''))).size, gzipSync(text(f)).length].map((n) => n / 1024);
    const [js, jsWire] = size(m.js) as [number, number];
    const [css, cssWire] = size(m.css) as [number, number];
    expect(js).toBeLessThan(150);
    expect(jsWire).toBeLessThan(45);
    expect(css).toBeLessThan(40);
    expect(cssWire).toBeLessThan(10);
  });
  it('React is the whiteboard’s, and the copy-as-picture code is not in it', () => {
    const js = text(m.js);
    expect(js).toContain('globalThis.__rotakitHost.react');
    expect(js).not.toMatch(/react\.transitional\.element|Minified React error/);
    expect(js).not.toContain('copyElement');
    expect(js).not.toContain('Copy his chart');
  });
  it('every style rule is under .rotakit', () => {
    const out: string[] = [];
    postcss.parse(text(m.css)).walkRules((r) => void out.push(...r.selectors));
    expect(out.length).toBeGreaterThan(150);
    expect(out.filter((s) => !/^\.rotakit(?![\w-])/.test(s))).toEqual([]);
  });
});

describe('scopeCss', () => {
  const css = (s: string, js = 'x("lvl-"+1);`mk-${a}`;"seen"') => scopeCss(s, classUsed(js)).replace(/\s+/g, ' ');
  it('page-wide selectors become the widget', () => {
    expect(css('body { margin: 0 }')).toContain('.rotakit { margin: 0 }');
    expect(css('* { top: 0 }')).toContain('.rotakit, .rotakit * { top: 0 }');
  });
  it('drops classes the kit never draws, keeps those named or built from a named start', () => {
    const out = css('.seen { top: 1px } .gone { top: 2px } .seen .gone, .mk-a { top: 3px }');
    expect(out).toContain('.rotakit .seen { top: 1px }');
    expect(out).not.toContain('gone');
    expect(out).toContain('.rotakit .mk-a { top: 3px }');
  });
  it('the computer layout only', () => {
    const out = css('@media (max-width: 767px) { .seen { top: 7px } } @media (min-width: 768px) { .seen { top: 8px } }');
    expect(out).not.toContain('7px');
    expect(out).toContain('.rotakit .seen { top: 8px }');
    expect(out).not.toContain('@media');
  });
  it('a page-wide rule nobody thought of stops the build', () => expect(() => css('@font-face { font-family: X }')).toThrow(/page-wide/));
});

describe('who may read the files (vercel.json)', () => {
  const WB = 'https://gauntlet-home.vercel.app';
  const allow = (path: string, origin?: string, host = 'rotationkit.vercel.app') => hostHeaders(path, host, origin ? { origin } : {}).get('Access-Control-Allow-Origin');
  it.each(['/rotakit/manifest.json', '/rotakit/rotakit-0123456789.js', '/data/seasons.json', '/data/2026-27/teams/ORL.json'])('%s: the whiteboard only', (p) => {
    expect(allow(p, WB)).toBe(WB);
    expect(allow(p, 'https://example.com')).toBeUndefined();
    expect(allow(p, `${WB}.example.com`)).toBeUndefined();
    expect(allow(p)).toBeUndefined();
    expect(allow(p, WB, 'another-copy.vercel.app')).toBeUndefined();
    // a stored answer for one site is never given to another
    expect(hostHeaders(p, '', {}).get('Vary')).toBe('Origin');
  });
  it('no other page', () => expect(allow('/player/ORL/1630532', WB)).toBeUndefined());
  it('the manifest is always asked for again; the files named by their content are kept', () => {
    expect(hostHeaders('/rotakit/manifest.json', '', {}).get('Cache-Control')).toBe('no-cache');
    expect(hostHeaders('/rotakit/rotakit-0123456789.js', '', {}).get('Cache-Control')).toContain('immutable');
  });
});

it('where the kit reads its data: the site it came from; the real site when the whiteboard runs a kept copy', () => {
  expect(originOf('https://rotationkit.vercel.app/rotakit/rotakit-1.js')).toBe('https://rotationkit.vercel.app');
  expect(originOf('http://localhost:4174/rotakit/rotakit-1.js')).toBe('http://localhost:4174');
  expect(originOf('blob:https://gauntlet-home.vercel.app/1-2-3')).toBe(SITE_URL);
});

// ---- the widgets next to the site's own pages ----

// The private site's pages, with their loading done: the first drawing starts each load, the next has the answers.
const loads = vi.hoisted(() => new Map<string, { p: Promise<unknown>; got?: unknown }>());
vi.mock('../src/app/site.ts', async (real) => ({ ...(await real<typeof import('../src/app/site.ts')>()), IS_PRIVATE: true }));
vi.mock('../src/app/hooks.ts', async (real) => ({
  ...(await real<typeof import('../src/app/hooks.ts')>()),
  useAsync: <T,>(load: () => Promise<T>, deps: unknown[]): Async<T> => {
    const key = `${load.toString()}${JSON.stringify(deps)}`;
    if (!loads.has(key)) {
      const entry: { p: Promise<unknown>; got?: unknown } = { p: Promise.resolve() };
      entry.p = load().then((v) => (entry.got = v), () => undefined);
      loads.set(key, entry);
    }
    const e = loads.get(key)!;
    return e.got === undefined ? { status: 'loading' } : { status: 'ok', value: e.got as T };
  },
}));

async function draw(el: ReactElement): Promise<string> {
  for (let n = -1; n !== loads.size; ) {
    n = loads.size;
    renderToStaticMarkup(el);
    await Promise.all([...loads.values()].map((l) => l.p));
  }
  return renderToStaticMarkup(el);
}

/** The element whose opening tag has `mark`, whole. */
function part(html: string, mark: string): string {
  const at = html.indexOf(mark);
  if (at < 0) throw new Error(`not drawn: ${mark}`);
  const from = html.lastIndexOf('<', at);
  const tag = /^<(\w+)/.exec(html.slice(from))![1]!;
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g');
  re.lastIndex = from;
  for (let depth = 0, m = re.exec(html); m; m = re.exec(html)) {
    depth += m[1] ? -1 : 1;
    if (!depth) return html.slice(from, re.lastIndex);
  }
  throw new Error(`not closed: ${mark}`);
}

describe('each widget is the site’s own view of the same data', () => {
  const season = '2025-26';
  const team = 'ORL';
  const player = 1630532;
  const nav = () => undefined;
  const base = { seasons: [season], season, nav };
  const PICKS: [string, Filters][] = [
    ['season', DEFAULT_FILTERS],
    ['last 10 at home', { ...DEFAULT_FILTERS, window: 10, venue: 'home' }],
    ['last 5, rested, blowout time counted', { window: 5, venue: 'all', rest: 'rested', blowout: false }],
  ];
  beforeAll(() => {
    vi.stubGlobal('fetch', async (url: string) => {
      const path = url.replace(/^\/data\//, '');
      const made = generatedFile('data', path);
      return new Response(made === undefined ? readFileSync(join('data', path), 'utf8') : JSON.stringify(made));
    });
  });
  afterAll(() => vi.unstubAllGlobals());

  const kit = async () => {
    const [blocks, { loadPlayerGames }, { LinkCtx }] = await Promise.all([import('../src/rotakit/blocks.tsx'), import('../src/components/PlayerGames.tsx'), import('../src/components/Links.tsx')]);
    const page = (el: ReactElement, filters: Filters) => createElement(LinkCtx.Provider, { value: { seasons: [season], season, filters, team } }, el);
    return { ...blocks, data: await loadPlayerGames(season, team, player), page };
  };

  it.each(PICKS)('PlayerBars and his FirstChange: %s', async (_, filters) => {
    const { PlayerBlock, data, page } = await kit();
    const { PlayerView } = await import('../src/components/PlayerView.tsx');
    const site = await draw(page(createElement(PlayerView, { ...base, route: { view: 'player', team, player, season, filters } }), filters));
    const bars = await draw(createElement(PlayerBlock, { data, season, team, filters, player, bars: true }));
    const change = await draw(createElement(PlayerBlock, { data, season, team, filters, player, bars: false }));
    for (const mark of ['data-testid="player-grid"', 'data-testid="player-avg-top"', 'data-testid="selection-label"', 'data-testid="player-title"']) expect(part(bars, mark), mark).toBe(part(site, mark));
    expect(bars.match(/data-testid="(game|out)-row"/g)!.length).toBeGreaterThan(2);
    expect(part(change, 'data-testid="sit-line"')).toBe(part(site, 'data-testid="sit-line"'));
  }, 60_000);

  it.each(PICKS)('a team’s FirstChange: %s', async (_, filters) => {
    const { TeamFirstChange, data, page } = await kit();
    const { TeamView } = await import('../src/components/TeamView.tsx');
    const site = await draw(page(createElement(TeamView, { ...base, team, route: { view: 'team', team, season, filters } }), filters));
    const mine = await draw(createElement(TeamFirstChange, { data, season, team, filters }));
    const rows = (html: string, id: string) =>
      [...html.matchAll(new RegExp(`data-testid="${id}" data-player="(\\d+)"`, 'g'))].map((m) => [m[1], [...part(html, m[0]).matchAll(/<td class="sit-cell.*?<\/td>/g)].map((c) => c[0])]);
    const want = rows(site, 'avg-row');
    expect(want.length).toBeGreaterThan(8);
    expect(rows(mine, 'first-change-row')).toEqual(want);
    expect(part(mine, 'data-testid="selection-label"')).toBe(part(site, 'data-testid="selection-label"'));
  }, 60_000);

  it('GameChart', async () => {
    const { GameBlock, page } = await kit();
    const { GameView } = await import('../src/components/GameView.tsx');
    const { loadGame, loadIndex, loadSchedule } = await import('../src/app/data.ts');
    const index = await loadIndex(season);
    const { id } = index.filter((e) => e.home === team && e.periods > 4).at(-1)!; // with an overtime
    const site = await draw(page(createElement(GameView, { ...base, route: { view: 'game', game: id, team, season, filters: DEFAULT_FILTERS } }), DEFAULT_FILTERS));
    const mine = await draw(createElement(GameBlock, { g: await loadGame(season, id), index, schedule: await loadSchedule(season).catch(() => null), team }));
    for (const mark of ['data-testid="game-chart"', 'data-testid="chart-legend"']) expect(part(mine, mark), mark).toBe(part(site, mark));
    // the date is a link in the widget, plain text on the page itself
    expect(part(mine, 'data-testid="game-head"').replace(/<a [^>]*data-testid="game-link">(.*?)<\/a>/, '$1')).toBe(part(site, 'data-testid="game-head"'));
  }, 60_000);
});
