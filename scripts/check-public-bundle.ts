// RK-40: the public build must not carry the private site's things in its files (hidden on screen is not enough).
// Runs after `vite build` in `npm run build` and fails the build (so nothing is deployed and the last good version
// stays up) when a file of the public build contains a blocked word. A private build (VITE_SITE=private) is skipped.
// Usage: tsx scripts/check-public-bundle.ts [dir]   (default dist)

import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isPrivateSite } from '../src/app/site.ts';

/** Words that only the private site may contain (case and spaces ignored: "Hoops Junkie" too). */
export const BLOCKED: RegExp[] = [/hoops\s*junkie/i, /\/api\/live/];

const TEXT = new Set(['.js', '.mjs', '.css', '.html', '.json', '.xml', '.txt', '.svg', '.webmanifest', '.map']);

/** Every "file: word" hit under `dir`. */
export function findBlocked(dir: string): string[] {
  const hits: string[] = [];
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (TEXT.has(extname(e.name).toLowerCase())) {
        const text = readFileSync(p, 'utf8');
        for (const re of BLOCKED) {
          const m = re.exec(text);
          if (m) hits.push(`${relative(dir, p)}: "${m[0]}"`);
        }
      }
    }
  };
  walk(dir);
  return hits;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const dir = process.argv[2] ?? 'dist';
  if (isPrivateSite(process.env.VITE_SITE)) {
    console.log('check-public-bundle: private build (VITE_SITE=private), nothing to check');
  } else {
    const hits = findBlocked(dir);
    if (hits.length) {
      console.error(`check-public-bundle: the public build contains private-only text (${hits.length} files):\n  ${hits.slice(0, 20).join('\n  ')}`);
      process.exit(1);
    }
    console.log(`check-public-bundle: ${dir} has no private-only text`);
  }
}
