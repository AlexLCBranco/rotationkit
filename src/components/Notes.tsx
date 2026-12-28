// RK-61 (private site): his notes on a player: in the left column of the player's page, and a small dot by the name on
// roster lines and in "My players".

import { useEffect, useRef, useState } from 'react';
import { shortDate } from '../app/labels.ts';
import { addNote, deleteNote, editNote, giveBack, notes, type Note } from '../app/notes.ts';

/** One line to type in. Enter or leaving it (a click elsewhere, another page, closing the tab) saves; Esc does not. */
function Box({ first = '', label, onSave, onClose }: { first?: string; label: string; onSave: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState(first);
  const now = useRef({ text, onSave });
  now.current = { text, onSave };
  const done = useRef(false);
  const save = () => {
    if (done.current) return;
    done.current = true;
    if (now.current.text.trim() !== first) now.current.onSave(now.current.text);
  };
  useEffect(() => {
    done.current = false;
    addEventListener('pagehide', save);
    return () => {
      removeEventListener('pagehide', save);
      save();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input
      type="text"
      className="note-box"
      autoFocus
      value={text}
      aria-label={label}
      placeholder="Type your note"
      onChange={(e) => setText(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') done.current = true;
        if (e.key === 'Enter' || e.key === 'Escape') onClose();
      }}
      onBlur={onClose}
      data-testid="note-box"
    />
  );
}

/** Under the two short lines. (Closing a box takes it off the page, and that saves it.) */
export function PlayerNotes({ player }: { player: number }) {
  const list = notes.use()[player] ?? [];
  /** The note in its box; 'new' = a new one. */
  const [open, setOpen] = useState<number | 'new' | null>(null);
  const [gone, setGone] = useState<Note | null>(null);
  const undo = () => {
    if (gone) giveBack(player, gone);
    setGone(null);
  };
  const drop = (n: Note) => {
    deleteNote(player, n.id);
    setGone(n);
  };
  useEffect(() => {
    if (!gone) return;
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z' || (e.target as Element).closest?.('input, textarea')) return;
      e.preventDefault();
      undo();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });
  const close = () => setOpen(null);
  return (
    <div className="notes" data-testid="notes">
      {open === 'new' ? (
        <Box label="New note" onSave={(t) => (setGone(null), addNote(player, t))} onClose={close} />
      ) : (
        <button type="button" className="link note-add" onClick={() => setOpen('new')} data-click="write a note about him" data-testid="note-add">
          + note
        </button>
      )}
      {gone && (
        <p className="note-gone muted" role="status" data-testid="note-gone">
          Note deleted.{' '}
          <button type="button" className="link" onClick={undo} data-click="bring the note back (Ctrl+Z does too)" data-testid="note-undo">
            Undo
          </button>
        </p>
      )}
      {list.length > 0 && (
        <ul>
          {list.map((n) =>
            open === n.id ? (
              <li key={n.id}>
                <Box label="Change the note" first={n.text} onSave={(t) => (t.trim() ? (setGone(null), editNote(player, n.id, t)) : drop(n))} onClose={close} />
              </li>
            ) : (
              <li key={n.id} className="note" data-testid="note">
                <button type="button" className="note-text" onClick={() => setOpen(n.id)} data-click="change this note" data-testid="note-text">
                  {n.text}
                </button>{' '}
                <span className="note-day muted">{shortDate(n.day)}</span>
                <button type="button" className="note-x" aria-label="Delete this note" onClick={() => drop(n)} data-click="delete this note" data-testid="note-delete">
                  ×
                </button>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}

/** By the name of a player with a note; pointing at it shows the newest one. */
export function NoteDot({ id }: { id: number }) {
  const n = notes.use()[id]?.[0];
  if (!n) return null;
  const words = `Your note, ${shortDate(n.day)}: ${n.text}`;
  return <span className="note-dot" role="img" title={words} aria-label={words} data-testid="note-dot" />;
}
