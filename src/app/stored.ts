// RK-58, RK-60, RK-61 (private site): one thing kept in this browser and read by many parts of the page. A change shows
// everywhere at once, in other tabs too. Storage that is blocked: the choice lasts until the page is closed.

import { useSyncExternalStore } from 'react';

export interface Stored<T> {
  get: () => T;
  set: (v: T) => void;
  use: () => T;
}

/** `read` makes a good value of whatever stands in the browser or in a file (it never throws). */
export function stored<T>(key: string, read: (v: unknown) => T): Stored<T> {
  const subs = new Set<() => void>();
  const load = (): T => {
    try {
      return read(JSON.parse(localStorage.getItem(key) ?? 'null'));
    } catch {
      return read(null);
    }
  };
  let now: { v: T } | null = null;
  const get = () => (now ??= { v: load() }).v;
  const tell = () => subs.forEach((f) => f());
  const onStorage = (e: StorageEvent) => {
    if (e.key !== key && e.key !== null) return;
    now = null;
    tell();
  };
  const subscribe = (f: () => void) => {
    if (!subs.size) addEventListener('storage', onStorage);
    subs.add(f);
    return () => {
      subs.delete(f);
      if (!subs.size) removeEventListener('storage', onStorage);
    };
  };
  return {
    get,
    set: (v) => {
      now = { v };
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {
        // storage blocked: kept until the page is closed
      }
      tell();
    },
    use: () => useSyncExternalStore(subscribe, get, get),
  };
}
