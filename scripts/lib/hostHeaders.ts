// RK-48: vercel.json's `headers` rules, applied by `vite preview` too, so the tests see the headers the live site sends.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

interface Rule {
  source: string;
  has?: ({ type: 'header'; key: string; value: string } | { type: 'host'; value: string })[];
  headers: { key: string; value: string }[];
}

const rules = (): Rule[] => (JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'vercel.json'), 'utf8')) as { headers: Rule[] }).headers;

/** The headers the host adds to an answer, as [name, value]; a later rule wins. */
export function hostHeaders(path: string, host: string, request: Record<string, string | string[] | undefined>): Map<string, string> {
  const out = new Map<string, string>();
  for (const r of rules()) {
    if (!new RegExp(`^${r.source}$`).test(path)) continue;
    if (!(r.has ?? []).every((h) => (h.type === 'host' ? host === h.value : request[h.key.toLowerCase()] === h.value))) continue;
    for (const h of r.headers) out.set(h.key, h.value);
  }
  return out;
}
