// RK-48: a page of the whiteboard's own site (gauntlet-home; nothing is asked of the real one), with its own React and
// its own loud styles, loading the kit the way the gauntlet loads bettracker's (gauntlet src/bets/betKit.ts).

import { build } from 'esbuild';
import type { Page } from '@playwright/test';
import { WHITEBOARD_ORIGIN } from '../src/rotakit/api.ts';

export const KIT_SITE = 'http://localhost:4174';
const HOSTILE = `
  html { font-size: 21px; }
  body { margin: 40px; font: italic 700 22px/2.4 Georgia, serif; color: rgb(255, 0, 0); background: #fff; letter-spacing: 3px; word-spacing: 9px; text-transform: uppercase; text-align: right; text-indent: 30px; }
  * { box-sizing: content-box; }
  div, p, h1, table, td, th { margin: 7px; padding: 5px; border: 2px dashed blue; }
  span, a { color: rgb(0, 0, 255); font-size: 30px; text-decoration: underline; background: rgb(0, 255, 0); }
  img, svg { display: block; max-width: 100%; height: auto; }
`;

/** Opens the page and runs `draw` (it has `kit`, `manifest` and `show(name, props, scale)`). `origin`: another site instead. */
export async function openKitPage(page: Page, draw: string, origin: string = WHITEBOARD_ORIGIN) {
  const script = `
    import * as react from 'react';
    import * as reactDom from 'react-dom';
    import * as jsxRuntime from 'react/jsx-runtime';
    import { createRoot } from 'react-dom/client';
    const SITE = ${JSON.stringify(KIT_SITE)};
    try {
      const manifest = await (await fetch(SITE + '/rotakit/manifest.json', { cache: 'no-cache' })).json();
      globalThis.__rotakitHost = { react, reactDom, jsxRuntime, api: manifest.api };
      const kit = await import(SITE + manifest.js);
      await new Promise((done) => {
        const link = document.createElement('link');
        Object.assign(link, { rel: 'stylesheet', href: SITE + manifest.css, onload: done, onerror: done });
        document.head.prepend(link);
      });
      const show = (name, props, scale = 1) => {
        const box = document.createElement('div');
        box.style.cssText = 'all: initial; display: block; width: max-content; transform-origin: 0 0; transform: scale(' + scale + ')';
        document.getElementById('root').append(box);
        const root = createRoot(box);
        root.render(react.createElement(kit[name], props));
        return root;
      };
      globalThis.kit = kit;
      globalThis.show = show;
      ${draw}
      document.body.dataset.kit = 'loaded';
    } catch (e) {
      document.body.dataset.kit = 'failed: ' + e.message;
    }
  `;
  const out = await build({ stdin: { contents: script, resolveDir: process.cwd(), loader: 'js' }, bundle: true, format: 'esm', target: 'es2022', write: false, minify: true, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent' });
  await page.route(`${origin}/**`, (r) =>
    r.request().url().endsWith('host.js')
      ? r.fulfill({ contentType: 'text/javascript', body: out.outputFiles[0]!.text })
      : r.fulfill({ contentType: 'text/html', body: `<!doctype html><html><head><style>${HOSTILE}</style></head><body><p id="mine">the page's own text</p><div id="root"></div><script type="module" src="/host.js"></script></body></html>` }),
  );
  await page.goto(`${origin}/rotakit-host-test`);
  await page.locator('body[data-kit]').waitFor();
}
