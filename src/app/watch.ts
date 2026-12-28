// RK-58 (private site): the players he follows, by player id (so a traded player keeps his one star), newest star first.

import { IN_KIT } from './kit.ts';
import { IS_PRIVATE } from './site.ts';
import { stored } from './stored.ts';

/** Stars, notes and his own names: his own pages only, not the whiteboard's widgets (another site: its own storage). */
export const MINE: boolean = IS_PRIVATE && !IN_KIT;

export const readStars = (v: unknown): number[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is number => Number.isInteger(x) && x > 0))] : []);
export const stars = stored('rk.watch', readStars);

export const toggleStar = (id: number) => {
  const now = stars.get();
  stars.set(now.includes(id) ? now.filter((x) => x !== id) : [id, ...now]);
};
