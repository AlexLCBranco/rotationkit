// RK-48: vercel.json's `headers` rules, applied by `vite preview` too, so the tests see the headers the live site sends.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

interface Rule {
  source: string;
  has?: unknown;
  headers: { key: string; value: string }[];
}

const rules = (): Rule[] => (JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'vercel.json'), 'utf8')) as { headers: Rule[] }).headers;

/** The headers the host adds to an answer; a later rule wins. */
export function hostHeaders(path: string): Map<string, string> {
  // Vercel lets every site read a static file unless a rule says otherwise (seen on the live site, 2026-12-24).
  const out = new Map([['Access-Control-Allow-Origin', '*']]);
  for (const r of rules()) {
    if (r.has) throw new Error('hostHeaders: "has" conditions are not known here');
    if (new RegExp(`^${r.source}$`).test(path)) for (const h of r.headers) out.set(h.key, h.value);
  }
  return out;
}
