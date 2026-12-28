// RK-61: his notes: newest first, an edit keeps the day, a delete can be taken back, the list file.

import { beforeEach, expect, it, vi } from 'vitest';

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  vi.resetModules();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
});
const load = async () => ({ ...(await import('../src/app/notes.ts')), ...(await import('../src/app/myList.ts')) });

it('add, edit, delete, give back: by player, newest first, each with its day', async () => {
  const { addNote, editNote, deleteNote, giveBack, notes } = await load();
  addNote(7, '  sits late in close games ', new Date(2026, 11, 26, 23, 30));
  addNote(7, 'plays all of the 4th', new Date(2026, 11, 27, 9));
  addNote(7, '   ');
  addNote(8, 'x', new Date(2026, 11, 27));
  const texts = () => notes.get()[7]!.map((n) => [n.text, n.day]);
  expect(texts()).toEqual([['plays all of the 4th', '2026-12-27'], ['sits late in close games', '2026-12-26']]);
  const old = notes.get()[7]![1]!;
  editNote(7, old.id, 'sits late');
  expect(texts()[1]).toEqual(['sits late', '2026-12-26']);
  const now = notes.get()[7]![1]!;
  deleteNote(7, now.id);
  expect(texts()).toHaveLength(1);
  giveBack(7, now);
  expect(texts()).toEqual([['plays all of the 4th', '2026-12-27'], ['sits late', '2026-12-26']]);
  deleteNote(8, notes.get()[8]![0]!.id);
  expect(Object.keys(JSON.parse(kept.get('rk.notes')!))).toEqual(['7']);
});

it('the file carries stars, names and notes; an import doubles nothing and takes nothing away', async () => {
  const { addNote, notes, exportText, exportWords, importText } = await load();
  const { stars } = await import('../src/app/watch.ts');
  const { names } = await import('../src/app/patternNames.ts');
  stars.set([7]);
  names.set({ rest: 'Don time' });
  addNote(7, 'one', new Date(2026, 11, 26));
  expect(exportWords()).toBe('1 starred player, 1 pattern name, 1 note');
  const text = exportText();
  const before = notes.get();
  addNote(7, 'two', new Date(2026, 11, 27));
  expect(importText(text)).toBe('1 starred player, 1 pattern name, 1 note');
  expect(notes.get()[7]!.map((n) => n.text)).toEqual(['two', 'one']);
  stars.set([]); names.set({ rest: 'Mitchell minutes' }); notes.set({});
  importText(text);
  expect([stars.get(), names.get().rest, notes.get()]).toEqual([[7], 'Don time', before]);
});

it('broken notes in the browser or a file are left out', async () => {
  const { readNotes } = await load();
  expect(readNotes({ 7: [{ id: 1, text: 'ok', day: '2026-12-26' }, { id: 2, text: '', day: '2026-12-26' }, null, { id: 3, text: 'x', day: 'soon' }], him: [], 8: 'no' })).toEqual({ 7: [{ id: 1, text: 'ok', day: '2026-12-26' }] });
  expect([readNotes(null), readNotes([1]), readNotes('x')]).toEqual([{}, {}, {}]);
});
