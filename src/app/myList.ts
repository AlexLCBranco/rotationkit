// RK-58 (private site): "Export / Import my list": everything he made himself (kept only in this browser) in one small
// file. Each part is a line of PARTS; a file may miss some (an older one) or have more (a newer one).

import { addNotes, notes, readNotes } from './notes.ts';
import { addNames, changedNames, names, readNames } from './patternNames.ts';
import type { Stored } from './stored.ts';
import { readStars, stars } from './watch.ts';

const APP = 'hoop-rotations-my-list';

interface Part<T> {
  store: Stored<T>;
  read: (v: unknown) => T;
  /** What stands here plus what the file has: an import never takes anything away. */
  add: (now: T, file: T) => T;
  /** "3 starred players"; '' = nothing. */
  words: (v: T) => string;
}
const part = <T>(p: Part<T>) => p as unknown as Part<unknown>;
export const count = (n: number, one: string) => (n ? `${n} ${one}${n === 1 ? '' : 's'}` : '');

const PARTS: Record<string, Part<unknown>> = {
  stars: part({ store: stars, read: readStars, add: (now, file) => [...new Set([...now, ...file])], words: (v) => count(v.length, 'starred player') }),
  names: part({ store: names, read: readNames, add: addNames, words: (v) => count(changedNames(v), 'pattern name') }),
  notes: part({ store: notes, read: readNotes, add: addNotes, words: (v) => count(Object.values(v).flat().length, 'note') }),
};

const say = (of: (p: Part<unknown>, k: string) => unknown) =>
  Object.entries(PARTS)
    .map(([k, p]) => p.words(of(p, k)))
    .filter(Boolean)
    .join(', ');

export const exportText = () => JSON.stringify({ app: APP, version: 1, ...Object.fromEntries(Object.entries(PARTS).map(([k, p]) => [k, p.store.get()])) }, null, 1);
export const exportWords = () => say((p) => p.store.get()) || 'nothing yet';

/** Puts a file's things back; returns what it had, in words, or null when it is not such a file (nothing changes). */
export function importText(text: string): string | null {
  let v: Record<string, unknown>;
  try {
    v = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (v?.app !== APP) return null;
  for (const [k, p] of Object.entries(PARTS)) if (v[k] !== undefined) p.store.set(p.add(p.store.get(), p.read(v[k])));
  return say((p, k) => p.read(v[k])) || 'nothing';
}
