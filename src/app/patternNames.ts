// RK-60 (private site): his own names for the patterns of the First change boxes (domain/quarterPatterns.ts), kept in this
// browser. "Mitchell minutes" (starts, rests, finishes) is there from the start; an emptied box gives the plain words back.
// The whiteboard's widgets run on another site and cannot read them: they keep the plain words.

import { PATTERN_KINDS, type PatternKind, type PatternNames } from '../domain/quarterPatterns.ts';
import { stored } from './stored.ts';
import { MINE } from './watch.ts';

/** The patterns that can carry a name: "other" is a mix of them, not one pattern. */
export const NAMEABLE = PATTERN_KINDS.filter((k) => k !== 'other') as Exclude<PatternKind, 'other'>[];
export const NAME_MAX = 40;
export const FIRST_NAMES: PatternNames = { rest: 'Mitchell minutes' };

export const readNames = (v: unknown): PatternNames => {
  const from = (v && typeof v === 'object' && !Array.isArray(v) ? v : {}) as Record<string, unknown>;
  return { ...FIRST_NAMES, ...Object.fromEntries(NAMEABLE.flatMap((k) => (typeof from[k] === 'string' ? [[k, from[k].slice(0, NAME_MAX)]] : []))) };
};
export const names = stored('rk.names', readNames);

/** Names that are not as they were at the start. */
export const changedNames = (v: PatternNames) => NAMEABLE.filter((k) => (v[k] ?? '').trim() !== (FIRST_NAMES[k] ?? '')).length;
/** A file's names win over the ones here; its emptied box only over the name that was there from the start. */
export const addNames = (now: PatternNames, file: PatternNames): PatternNames =>
  Object.fromEntries(NAMEABLE.flatMap((k) => { const [a, b] = [now[k], file[k]]; const v = b?.trim() || (b === '' && a === FIRST_NAMES[k]) ? b : a; return v === undefined ? [] : [[k, v]]; }));

const NONE: PatternNames = {};
/** His names on his own pages; none on the public site and in the widgets. */
export const usePatternNames = (): PatternNames => { const n = names.use(); return MINE ? n : NONE; };

/** The third view of Leaders ("4th quarter: Mitchell minutes"); its rule stays the same. */
export const q4RestName = () => `4th quarter: ${(MINE && names.get().rest?.trim()) || 'rest and return'}`;
