// RK-36: the copy button (calendarkit's CopyButton, with footykit's icon): puts a picture of the block it sits in on
// the clipboard, ready to paste on the gauntlet's whiteboard. Shows "Copied" (or "Copy failed") for a moment, then
// the icon again. Tagged data-capture-exclude, so it is never in a picture. Not drawn where the browser can't copy
// pictures (some phones).

import { useState, type MouseEvent, type ReactNode } from 'react';
import { IN_KIT } from '../app/kit.ts';
import { GAUNTLET_DAY_TYPE, gauntletDayText } from '../domain/gauntletDay.ts';
import { canCopyImages, copyElement } from './copyAsImage.ts';

/** How long "Copied" / "Copy failed" stay. */
export const COPY_FEEDBACK_MS = 1500;

export interface CopyButtonProps {
  /** Tooltip and accessible name: what will be copied ("Copy both teams' chart as a picture"). */
  label: string;
  /** CSS selector of the ancestor to copy (closest to the button), or a function finding the node. */
  of: string | ((button: HTMLButtonElement) => HTMLElement | null);
  /** The picture's title line (teams, date, score). */
  title: string;
  /** The game day (YYYY-MM-DD) the gauntlet files the picture under (calendarkit CK-76). */
  day?: string | undefined;
  testId?: string;
  className?: string;
}

/** RK-48: no copy buttons on the whiteboard's widgets. */
export const CopyButton: (p: CopyButtonProps) => ReactNode = IN_KIT ? () => null : CopyButtonOnSite;

function CopyButtonOnSite({ label, of, title, day, testId = 'copy', className = '' }: CopyButtonProps) {
  const [state, setState] = useState<'idle' | 'busy' | 'copied' | 'error'>('idle');
  if (!canCopyImages()) return null;
  async function onClick(e: MouseEvent<HTMLButtonElement>) {
    e.stopPropagation(); // a card or chart click must not also open or pin something
    const button = e.currentTarget;
    setState('busy');
    try {
      const node = typeof of === 'string' ? button.closest<HTMLElement>(of) : of(button);
      if (!node) throw new Error('nothing to copy');
      await copyElement(node, { title, ...(day ? { extras: { [GAUNTLET_DAY_TYPE]: gauntletDayText(day, 'rotation') } } : {}) });
      setState('copied');
    } catch (error) {
      console.warn(`${label} failed`, error);
      setState('error');
    }
    setTimeout(() => setState('idle'), COPY_FEEDBACK_MS);
  }
  return (
    <button
      type="button"
      className={`copy-btn ${className}`}
      onClick={onClick}
      onPointerMove={(e) => e.stopPropagation()}
      disabled={state === 'busy'}
      data-capture-exclude="true"
      data-state={state}
      data-testid={testId}
      aria-label={label}
      title={label}
    >
      {state === 'copied' ? (
        'Copied'
      ) : state === 'error' ? (
        'Copy failed'
      ) : (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path fill="currentColor" d="M5 1.5h8.5V12H12V3H5z" />
          <path fill="currentColor" d="M2.5 4.5H11V15H2.5zM4 6v7.5h5.5V6z" />
        </svg>
      )}
    </button>
  );
}
