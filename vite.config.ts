import { defineConfig } from 'vitest/config';
import { loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { cpSync, createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, normalize } from 'node:path';
import { generatedFile, generatedFiles, seasonsIn } from './scripts/lib/generated.ts';
import { buildRotakit } from './scripts/build-rotakit.ts';
import { hostHeaders } from './scripts/lib/hostHeaders.ts';
import { withHead } from './scripts/lib/head.ts';
import { allPages, pageFiles } from './scripts/lib/pages.ts';
import { isPrivateSite } from './src/app/site.ts';
import { liveResponse } from './scripts/lib/liveFeed.ts';

// Committed data/ is served at /data in dev and copied to dist/data at build time (preview serves dist/).
// Generated files (scripts/lib/generated.ts, e.g. <season>/players.json) are built from the game files: written to
// dist/data at build time and generated on request in dev. They are never committed.
function dataDir(isPrivate: boolean): Plugin {
  const root = join(import.meta.dirname, 'data');
  // RK-40: the private build for the e2e tests goes to its own folder (--outDir dist-private).
  let dist = join(import.meta.dirname, 'dist');
  // Only a real `vite build` writes there: Vitest and the dev server also run closeBundle when they close.
  let building = false;
  const serve = (url: string | undefined, res: import('node:http').ServerResponse, next: () => void) => {
    if (!url?.startsWith('/data/')) return next();
    const rel = decodeURIComponent(url.slice(6).split('?')[0]!);
    const gen = generatedFile(root, rel);
    if (gen !== undefined) {
      res.setHeader('Content-Type', 'application/json');
      return void res.end(JSON.stringify(gen));
    }
    const file = normalize(join(root, rel));
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return next();
    res.setHeader('Content-Type', 'application/json');
    createReadStream(file).pipe(res);
  };
  return {
    name: 'rotationkit-data',
    configResolved: (c) => {
      building = c.command === 'build' && !process.env.VITEST;
      dist = isAbsolute(c.build.outDir) ? c.build.outDir : join(c.root, c.build.outDir);
    },
    configureServer: (s) => void s.middlewares.use((req, res, next) => serve(req.url, res, next)),
    // the host's own headers (vercel.json)
    configurePreviewServer: (s) => {
      s.middlewares.use((req, res, next) => {
        for (const [k, v] of hostHeaders((req.url ?? '/').split('?')[0]!)) res.setHeader(k, v);
        next();
      });
    },
    closeBundle: async () => {
      if (!building) return;
      const out = join(dist, 'data');
      cpSync(root, out, { recursive: true });
      for (const season of seasonsIn(root))
        for (const [path, content] of Object.entries(generatedFiles(root, season, isPrivate))) {
          mkdirSync(dirname(join(out, path)), { recursive: true });
          writeFileSync(join(out, path), JSON.stringify(content));
        }
      // RK-14: one real page per game, player and team (its own title and preview tags), sitemap.xml, robots.txt.
      const files = pageFiles(readFileSync(join(dist, 'index.html'), 'utf8'), allPages(root));
      let bytes = 0;
      for (const [path, text] of Object.entries(files)) {
        mkdirSync(dirname(join(dist, path)), { recursive: true });
        writeFileSync(join(dist, path), text);
        bytes += Buffer.byteLength(text);
      }
      // RK-48: the whiteboard's widgets, private site only
      if (isPrivate) {
        const m = await buildRotakit(join(dist, 'rotakit'));
        console.log(`rotakit ${m.version} (api ${m.api}): ${m.js}, ${m.css}`);
      }
      console.log(`generated pages: ${Object.keys(files).length} files, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
    },
  };
}

// RK-68: /api/live on this computer. Vercel runs api/live.ts; here the same code answers, and asks the NBA only with
// RK_LIVE=1. Without it every game is "about to start", so a test never depends on tonight's games.
function liveApi(site: string): Plugin {
  const serve = async (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next: () => void) => {
    if (!/^\/api\/live(\?|$)/.test(req.url ?? '')) return next();
    const quiet = isPrivateSite(site) && process.env.RK_LIVE !== '1';
    const r = quiet ? Response.json({ state: 'soon' }) : await liveResponse(new Request(new URL(req.url!, 'http://localhost')), site);
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(await r.text());
  };
  return {
    name: 'rotationkit-live',
    configureServer: (s) => void s.middlewares.use((req, res, next) => void serve(req, res, next)),
    configurePreviewServer: (s) => void s.middlewares.use((req, res, next) => void serve(req, res, next)),
  };
}

// RK-9 / RK-16: index.html gets its title, description and link-preview tags at build time, from src/app/site.ts.
const siteHead = (): Plugin => ({ name: 'rotationkit-head', transformIndexHtml: (html) => withHead(html, {}) });

export default defineConfig(({ mode }) => {
  const site = loadEnv(mode, import.meta.dirname, 'VITE_').VITE_SITE ?? '';
  return {
  // RK-40: the site setting as fixed text ("" when unset), so src/app/site.ts's IS_PRIVATE is decided at build time.
  define: { __VITE_SITE__: JSON.stringify(site), __ROTAKIT__: 'false' },
  plugins: [react(), dataDir(isPrivateSite(site)), liveApi(site), siteHead()],
  // who may read the files: the host's headers above only (Vite would add its own for localhost pages)
  preview: { cors: false },
  test: { include: ['tests/**/*.test.ts', 'src/**/*.test.ts'] },
  };
});
