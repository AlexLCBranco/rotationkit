// RK-48: builds the rotakit (src/rotakit/kit.tsx) into <build>/rotakit/, by the same contract as bettracker's betkit:
//   rotakit-<hash>.js   one ES module: the three widgets and nothing else of the site. React is NOT in it: `react`,
//                       `react/jsx-runtime` and `react-dom` read the whiteboard's copies from globalThis.__rotakitHost.
//   rotakit-<hash>.css  the site's own rules that the widgets use, every one kept under .rotakit.
//   manifest.json       { api, version, js, css }: what the whiteboard reads to find the files.
// Run by a private `vite build` (vite.config.ts); a public build has no kit.

import { build, transform, type Plugin } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import postcss, { type AtRule, type Rule } from 'postcss';
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { ROTAKIT_API, ROTAKIT_HOST } from '../src/rotakit/api.ts';

const REPO = join(import.meta.dirname, '..');
const ROOT = '.rotakit';

export interface Manifest {
  api: number;
  version: string;
  js: string;
  css: string;
}

// ---- the module: React from the page ----

const HOST = `globalThis.${ROTAKIT_HOST}`;
const named = (mod: object) => Object.keys(mod).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k) && k !== 'default').join(', ');
const SHIMS: Record<string, string> = {
  react: `const m = ${HOST}.react; export default m; export const { ${named(React)} } = m;`,
  'react/jsx-runtime': `const m = ${HOST}.jsxRuntime; export const { jsx, jsxs, Fragment } = m;`,
  'react-dom': `const m = ${HOST}.reactDom; export default m; export const { ${named(ReactDOM)} } = m;`,
};
const hostReact: Plugin = {
  name: 'rotakit-host-react',
  setup(b) {
    b.onResolve({ filter: /^react(-dom)?(\/.*)?$/ }, (a) =>
      a.path in SHIMS ? { path: a.path, namespace: 'rotakit-host', sideEffects: false } : { errors: [{ text: `rotakit: "${a.path}" is not given by the whiteboard's page` }] },
    );
    b.onLoad({ filter: /.*/, namespace: 'rotakit-host' }, (a) => ({ contents: SHIMS[a.path]!, loader: 'js' }));
  },
};

async function moduleText(): Promise<string> {
  const r = await build({
    entryPoints: [join(REPO, 'src/rotakit/kit.tsx')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    jsx: 'automatic',
    legalComments: 'none',
    define: { 'process.env.NODE_ENV': '"production"', __VITE_SITE__: '"private"', __ROTAKIT__: 'true' },
    plugins: [hostReact],
    logLevel: 'warning',
  });
  return r.outputFiles[0]!.text;
}

// ---- the stylesheet: the site's rules, only the ones the widgets use, only under .rotakit ----

/** Nothing of the whiteboard's own styles reaches a widget; the site's rules then start from the browser's defaults, as on the site. */
const RESET = `
${ROOT} { all: initial; display: block; }
${ROOT} :where(:not(svg, svg *)) { all: revert; }
${ROOT} svg { display: inline; vertical-align: baseline; max-width: none; }
`;

/** True when the module can put this class on an element: named in it, or built from a start named in it (`lvl-${…}`). */
export function classUsed(js: string): (cls: string) => boolean {
  const words = new Set(js.match(/[\w-]+/g));
  const starts = [...new Set([...js.matchAll(/([a-zA-Z][\w-]*-)\$\{/g)].map((m) => m[1]!))];
  return (cls) => words.has(cls) || starts.some((s) => cls.startsWith(s));
}

const PHONE = /^\(max-width:\s*767px\)$/;
const COMPUTER = /^\(min-width:\s*768px\)$/;

const under = (sel: string): string => {
  const s = sel.trim();
  if (s === ':root' || s === 'html' || s === 'body') return ROOT;
  if (s === '*') return `${ROOT}, ${ROOT} *`;
  if (s.startsWith(ROOT) && !/[\w-]/.test(s[ROOT.length] ?? '')) return s;
  return `${ROOT} ${s}`;
};

/** The site's stylesheet for the kit: the computer layout, no page-wide rule left. */
export function scopeCss(css: string, used: (cls: string) => boolean): string {
  const root = postcss.parse(css);
  root.walkComments((c) => void c.remove());
  root.walkAtRules('media', (m: AtRule) => {
    if (PHONE.test(m.params)) m.remove();
    else if (COMPUTER.test(m.params)) m.replaceWith(m.nodes ?? []);
  });
  root.walkAtRules((a) => {
    if (a.name !== 'media') throw new Error(`rotakit: a page-wide rule the kit does not know: @${a.name} ${a.params}`);
  });
  root.walkRules((r: Rule) => {
    const keep = r.selectors.filter((s) => [...s.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].every((m) => m[1] === ROOT.slice(1) || used(m[1]!)));
    if (!keep.length) return void r.remove();
    r.selectors = [...new Set(keep.map(under))];
  });
  root.walkAtRules('media', (m) => void (m.nodes?.length || m.remove()));
  // the site's pinned header is not there
  return `${RESET}${root.toString()}\n${ROOT} { --header-h: 0px; }\n`;
}

const hash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 10);

/** Writes the kit into `out`, served at /rotakit/. */
export async function buildRotakit(out: string): Promise<Manifest> {
  const js = await moduleText();
  const site = ['src/styles.css', 'src/rotakit/kit.css'].map((f) => readFileSync(join(REPO, f), 'utf8')).join('\n');
  const css = (await transform(scopeCss(site, classUsed(js)), { loader: 'css', minify: true })).code;
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const names = { js: `rotakit-${hash(js)}.js`, css: `rotakit-${hash(css)}.css` };
  writeFileSync(join(out, names.js), js);
  writeFileSync(join(out, names.css), css);
  const version = (JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { version: string }).version;
  const manifest: Manifest = { api: ROTAKIT_API, version, js: `/rotakit/${names.js}`, css: `/rotakit/${names.css}` };
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 1));
  return manifest;
}
