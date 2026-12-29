import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { dataVersion } from './data.ts';

export type Async<T> = { status: 'loading' } | { status: 'error'; error: string } | { status: 'ok'; value: T };

/** Run an async loader when deps change; while deps differ from the loaded ones it reports loading. */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]): Async<T> {
  const key = JSON.stringify(deps);
  const [state, setState] = useState<{ key: string; value: Async<T> }>({ key: '', value: { status: 'loading' } });
  useEffect(() => {
    let live = true;
    load().then(
      (value) => live && setState({ key, value: { status: 'ok', value } }),
      (e: unknown) => live && setState({ key, value: { status: 'error', error: e instanceof Error ? e.message : String(e) } }),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? state.value : { status: 'loading' };
}

/** RK-68: put it in a load's `deps` and the page reads its files again after refreshData. */
export const useDataVersion = () => useSyncExternalStore(dataVersion.subscribe, dataVersion.get, dataVersion.get);

export function remember(key: string, value?: string): string | null {
  try {
    if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Width of an element that may mount later (a callback ref, so a view switched on after the first render is measured too). */
export function useElementWidth<T extends HTMLElement>() {
  const [w, setW] = useState(0);
  const ro = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: T | null) => {
    ro.current?.disconnect();
    ro.current = null;
    if (!el) return;
    setW(el.getBoundingClientRect().width);
    ro.current = new ResizeObserver(([e]) => setW(e!.contentRect.width));
    ro.current.observe(el);
  }, []);
  return [ref, w] as const;
}
