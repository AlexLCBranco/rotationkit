// RK-48: the whiteboard's widget kit: its manifest and size, its styles staying inside it, the headers that let the
// whiteboard (and nobody else) read it, and each widget saying the same as the site's own page from the same data, in its
// own look (RK-49).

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
import { WHITEBOARD_ORIGIN } from '../src/rotakit/api.ts';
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
    expect(out.length).toBeGreaterThan(100);
    expect(out.filter((s) => !/^\.rotakit(?![\w-])/.test(s))).toEqual([]);
  });
});

it("RK-49: the widgets' look is in the kit's stylesheet only, never in the site's", () => {
  const own = /\.(wb-|gc-board|gc-foul-mark|rotakit)/;
  expect(readFileSync('src/rotakit/kit.css', 'utf8')).toMatch(own);
  expect(readFileSync('src/styles.css', 'utf8')).not.toMatch(own);
});

it('RK-49: no text of the widgets is under 12 px (the Slate widget has 11)', () => {
  const sizes = [...readFileSync('src/rotakit/kit.css', 'utf8').matchAll(/font-size:\s*([\d.]+)px/g)].map((m) => Number(m[1]));
  expect(sizes.length).toBeGreaterThan(10);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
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
  // One fixed answer for everybody: a browser lets only the named site read the file. Without a rule it is "*" (everyone).
  it.each(['/rotakit/manifest.json', '/rotakit/rotakit-0123456789.js', '/data/seasons.json', '/data/2026-27/teams/ORL.json'])('%s: the whiteboard only', (p) => expect(hostHeaders(p).get('Access-Control-Allow-Origin')).toBe(WHITEBOARD_ORIGIN));
  it('the manifest is always asked for again; the files named by their content are kept', () => {
    expect(hostHeaders('/rotakit/manifest.json').get('Cache-Control')).toBe('no-cache');
    expect(hostHeaders('/rotakit/rotakit-0123456789.js').get('Cache-Control')).toContain('immutable');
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

const text = (html: string) => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const all = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1]!);
/** What the site's page has around its blocks: none of it is in a widget (RK-49). */
const FURNITURE = ['data-testid="player-head"', 'data-testid="readout"', 'data-testid="player-bar"', 'based on', 'data-testid="game-head"', 'data-testid="chart-legend"', 'data-testid="sit-key"', 'class="headshot', 'data-testid="help-q'];
const noFurniture = (html: string) => expect(FURNITURE.filter((f) => html.includes(f))).toEqual([]);

describe('each widget says what the site’s own view of the same data says', () => {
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
    // RK-60: the widgets run on another site and cannot read his own names: they say what the page says without names
    (await import('../src/app/patternNames.ts')).names.set({ rest: '' });
    const page = (el: ReactElement, filters: Filters) => createElement(LinkCtx.Provider, { value: { seasons: [season], season, filters, team } }, el);
    return { ...blocks, data: await loadPlayerGames(season, team, player), page };
  };

  it.each(PICKS)('PlayerBars and his FirstChange: %s', async (_, filters) => {
    const { PlayerBarsBlock, PlayerFirstChange, data, page } = await kit();
    const { PlayerView } = await import('../src/components/PlayerView.tsx');
    const { playerSelection } = await import('../src/components/PlayerGames.tsx');
    const { describeSelection } = await import('../src/app/labels.ts');
    const site = await draw(page(createElement(PlayerView, { ...base, route: { view: 'player', team, player, season, filters } }), filters));
    const c = playerSelection(data, season, team, player, filters);
    const bars = await draw(createElement(PlayerBarsBlock, { c, season, team, filters, player }));
    const change = await draw(createElement(PlayerFirstChange, { c, season, team, filters, player }));
    // the title line: who, the team, which games
    for (const [html, what] of [[bars, ''], [change, 'First changes · ']] as const) {
      expect(html.match(/<h1/g)).toHaveLength(1);
      expect(text(part(html, 'data-testid="widget-who"'))).toBe('Franz Wagner');
      expect(text(part(html, 'data-testid="widget-team"'))).toBe('ORL');
      expect(text(part(html, 'data-testid="widget-range"'))).toBe(what + describeSelection(c.sel, c.names));
      noFurniture(html);
    }
    // the same averages, games, bars and numbers
    // (RK-54 worded the page's line anew and added his halves and overtime; the widget keeps its own words)
    const averages = (html: string) => {
      const line = text(part(html, 'data-testid="player-avg-top"'));
      return [/(\d+) games? played: (\d+:\d\d)/, /([\d.]+) pts · ([\d.]+) reb · ([\d.]+) ast(.*)$/].flatMap((re) => re.exec(line)!.slice(1));
    };
    // (RK-57: the page's line ends with his shots and turnovers; the widget's does not)
    const shots = / · (FG \S+ · 3P \S+ · [\d.]+ TO|shots and turnovers known for \d+ of \d+ games)/;
    const [ours, theirsAvg] = [averages(bars), averages(site)];
    expect(theirsAvg.at(-1)).toMatch(shots);
    expect(ours).toEqual([...theirsAvg.slice(0, -1), theirsAvg.at(-1)!.replace(shots, '')]);
    const rows = (html: string) => html.split(/(?=data-testid="(?:game|out)-row")/).slice(1);
    const [mine, theirs] = [rows(bars), rows(site)];
    expect(mine.length).toBeGreaterThan(2);
    expect(mine.map((r) => r.slice(13, 21))).toEqual(theirs.map((r) => r.slice(13, 21)));
    const stints = (html: string) => all(html, /aria-label="(In [^"]*)"/g);
    const stats = (html: string) => all(html, /class="num(?: pv-stat)?"[^>]*>([^<]*)</g).slice(0, 4);
    const day = (html: string) => all(html, /<a class="link"[^>]*>([^<]*)</g)[0]!.slice(0, 6);
    for (const of of [stints, stats, day]) expect(mine.map((r) => of(r))).toEqual(theirs.map((r) => of(r)));
    expect(mine.flatMap(stints).length).toBeGreaterThan(5);
    // his boxes are the page's
    const boxes = (html: string) => [...html.matchAll(/title="([^"]*)" data-testid="sit-box" data-q="(\d)"/g)].map((m) => [m[2], m[1], text(part(html, m[0])).replace('First change ?', '')]); // (the page writes the boxes' name in the first one)
    expect(boxes(site)).toHaveLength(4);
    expect(boxes(change)).toEqual(boxes(site));
  }, 60_000);

  it('a whole season stands in columns side by side, every game once', async () => {
    const { PlayerBarsBlock, barsWidth, data } = await kit();
    const { playerListRows, playerSelection } = await import('../src/components/PlayerGames.tsx');
    const drawn = async (filters: Filters) => {
      const c = playerSelection(data, season, team, player, filters);
      const html = await draw(createElement(PlayerBarsBlock, { c, season, team, filters, player }));
      return { n: playerListRows(c).length, columns: html.split('data-testid="player-grid"').slice(1).map((g) => g.match(/data-testid="(game|out)-row"/g)!.length), width: barsWidth(c) };
    };
    const ten = await drawn({ ...DEFAULT_FILTERS, window: 10 });
    const all = await drawn(DEFAULT_FILTERS);
    expect(ten.columns).toEqual([ten.n]);
    expect(all.n).toBeGreaterThan(56);
    expect(all.columns).toHaveLength(3);
    expect(Math.max(...all.columns)).toBeLessThanOrEqual(28);
    expect(all.columns.reduce((a, b) => a + b)).toBe(all.n);
    expect(all.width).toBeGreaterThan(3 * ten.width);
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
    expect(text(part(mine, 'data-testid="widget-who"'))).toBe('Orlando Magic');
    expect(text(part(mine, 'data-testid="widget-range"'))).toMatch(/^First changes · (All 2025-26|Last \d+) /);
    noFurniture(mine);
  }, 60_000);

  it('GameChart', async () => {
    const { GameBlock, gameWidth, page } = await kit();
    const { GameView } = await import('../src/components/GameView.tsx');
    const { loadGame, loadIndex } = await import('../src/app/data.ts');
    const { id } = (await loadIndex(season)).filter((e) => e.home === team && e.periods > 4).at(-1)!; // with an overtime
    const g = await loadGame(season, id);
    const site = await draw(page(createElement(GameView, { ...base, route: { view: 'game', game: id, team, season, filters: DEFAULT_FILTERS } }), DEFAULT_FILTERS));
    const mine = await draw(createElement(GameBlock, { g, team }));
    expect(text(part(mine, 'data-testid="widget-title"'))).toContain(`${g.away.tri} ${g.away.score} @ `);
    expect(text(part(mine, 'data-testid="widget-title"'))).toMatch(/, 202\d · Final\/\d?OT/);
    noFurniture(mine);
    // the same players in the same order, the same stints, minutes and fouls
    const chart = (html: string) => part(html, 'data-testid="game-chart"');
    for (const re of [/data-testid="gc-player-row" data-player="(\d+)"/g, /data-testid="stint" (data-start="\d+" data-end="\d+")/g, /data-testid="gc-min">([^<]*)</g, /data-testid="gc-pf">([^<]*)</g]) {
      expect(all(chart(site), re).length).toBeGreaterThan(15);
      expect(all(chart(mine), re)).toEqual(all(chart(site), re));
    }
    expect(all(mine, /data-testid="(foul-mark)"/g)).toHaveLength(g.players.reduce((n, p) => n + (p.stints.length ? (p.fouls?.length ?? 0) : 0), 0));
    expect(gameWidth(g)).toBeLessThan(1100);
  }, 60_000);
});
