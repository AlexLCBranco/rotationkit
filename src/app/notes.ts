// RK-61 (private site): his notes on a player, by player id, newest first, kept in this browser (`rk.notes`).

import { stored } from './stored.ts';

export interface Note {
  /** When it was made (ms): its order and its own mark. */
  id: number;
  text: string;
  /** The day he wrote it, his own time (YYYY-MM-DD). An edit keeps it. */
  day: string;
}
export type Notes = Record<string, Note[]>;

const sorted = (l: Note[]) => [...l].sort((a, b) => b.id - a.id);
const isNote = (n: unknown): n is Note => {
  const x = n as Note | null;
  return !!x && Number.isFinite(x.id) && typeof x.text === 'string' && !!x.text.trim() && /^\d{4}-\d\d-\d\d$/.test(x.day);
};
export const readNotes = (v: unknown): Notes =>
  Object.fromEntries(
    Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).flatMap(([p, l]) => {
      const good = /^\d+$/.test(p) && Array.isArray(l) ? l.filter(isNote).map(({ id, text, day }) => ({ id, text, day })) : [];
      return good.length ? [[p, sorted(good)]] : [];
    }),
  );
export const notes = stored('rk.notes', readNotes);

/** A file's notes beside the ones here; one that stands in both stays as it is here. */
export const addNotes = (now: Notes, file: Notes): Notes =>
  Object.fromEntries([...new Set([...Object.keys(now), ...Object.keys(file)])].map((p) => [p, sorted([...(now[p] ?? []), ...(file[p] ?? []).filter((n) => !now[p]?.some((x) => x.id === n.id))])]));

const put = (player: number, list: Note[]) => {
  const { [player]: _, ...rest } = notes.get();
  notes.set(list.length ? { ...rest, [player]: sorted(list) } : rest);
};
const of = (player: number) => notes.get()[player] ?? [];

export function addNote(player: number, text: string, now = new Date()) {
  if (!text.trim()) return;
  const id = Math.max(now.getTime(), (of(player)[0]?.id ?? 0) + 1);
  put(player, [{ id, text: text.trim(), day: now.toLocaleDateString('en-CA') }, ...of(player)]);
}
export const editNote = (player: number, id: number, text: string) => put(player, of(player).map((n) => (n.id === id ? { ...n, text: text.trim() } : n)));
export const deleteNote = (player: number, id: number) => put(player, of(player).filter((n) => n.id !== id));
/** Undo of a delete: at its old place. */
export const giveBack = (player: number, note: Note) => put(player, [note, ...of(player).filter((n) => n.id !== note.id)]);
