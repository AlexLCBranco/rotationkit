// RK-58 (private site): the star beside a player's name, the "My players" switch of Leaders, and the footer's
// "Export / Import my list".

import { useRef, useState } from 'react';
import { exportText, exportWords, importText } from '../app/myList.ts';
import { stars, toggleStar } from '../app/watch.ts';

export function Star({ id, name, className = '' }: { id: number; name: string; className?: string }) {
  const on = stars.use().includes(id);
  return (
    <button
      type="button"
      className={`star${on ? ' on' : ''} ${className}`}
      aria-label={on ? `Take ${name} off my players` : `Add ${name} to my players`}
      data-on={on ? '1' : '0'}
      data-click={on ? `take ${name} off your players` : `add ${name} to your players`}
      onMouseDown={(e) => e.preventDefault() /* the search box keeps the cursor */}
      onClick={(e) => {
        e.stopPropagation();
        toggleStar(id);
      }}
      data-capture-exclude="true"
      data-testid="star"
      data-player={id}
    >
      {on ? '★' : '☆'}
    </button>
  );
}

/** Beside the team picker, on every view of Leaders. */
export function MineSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="toggle mine-switch" title="Only the players you gave a star">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} data-testid="mine-switch" />
      <span>★ My players</span>
    </label>
  );
}

/** Why a list of "My players" is empty. */
export const NoneOfMine = () => (
  <p className="muted" data-testid="mine-empty">
    {stars.use().length ? 'None of your players is in this list.' : 'You have no players yet. Click the ☆ next to a name on a player’s page.'}
  </p>
);

export function MyListFile() {
  const input = useRef<HTMLInputElement>(null);
  const [said, setSaid] = useState('');
  const save = () => {
    const url = URL.createObjectURL(new Blob([exportText()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `hoop-rotations-my-list-${new Date().toLocaleDateString('en-CA')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaid(`Saved: ${exportWords()}.`);
  };
  const load = async (file: File | undefined) => {
    if (!file) return;
    const had = importText(await file.text());
    setSaid(had === null ? 'This is not a file from “Export my list”. Nothing changed.' : `Put back: ${had}.`);
  };
  return (
    <span className="my-list" data-testid="my-list">
      <button type="button" className="link" onClick={save} title="Your list lives only in this browser. The file keeps it safe." data-click="save your list in a small file" data-testid="list-export">
        Export my list
      </button>
      <button type="button" className="link" onClick={() => input.current?.click()} title="Adds what is in the file to what you have here. Nothing is taken away." data-click="pick a file you saved with “Export my list”" data-testid="list-import">
        Import my list
      </button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          void load(e.target.files?.[0]);
          e.target.value = ''; // the same file can be picked again
        }}
        data-testid="list-file"
      />
      {said && (
        <span role="status" data-testid="list-said">
          {said}
        </span>
      )}
    </span>
  );
}
