// RK-46: the busy marks on a player's game row: the team list's chips, with only LONG rest ("2d+") shown, so a normal
// game has none. New York's first games of 2026-27.

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ScheduleChips } from '../src/components/ScheduleChips.tsx';
import { scheduleTags } from '../src/domain/scheduleTags.ts';

const S = [
  { id: '0022600002', date: '2026-10-20', away: 'PHI', home: 'NYK' },
  { id: '0022600008', date: '2026-10-23', away: 'NYK', home: 'BOS' },
  { id: '0022600114', date: '2026-10-25', away: 'ORL', home: 'NYK' },
  { id: '0022600129', date: '2026-10-27', away: 'DET', home: 'NYK' },
  { id: '0022600137', date: '2026-10-28', away: 'NYK', home: 'CHI' },
  { id: '0022600018', date: '2026-10-30', away: 'NYK', home: 'PHI' },
  { id: '0022600161', date: '2026-11-02', away: 'BKN', home: 'NYK' },
  { id: '0022600177', date: '2026-11-04', away: 'CHI', home: 'NYK' },
];
const tags = scheduleTags(S, 'NYK');
const chips = (id: string, rest: boolean | 'long' = 'long') =>
  [...renderToStaticMarkup(createElement(ScheduleChips, { tags: tags.get(id), rest })).matchAll(/data-testid="(tag-[^"]+)"[^>]*>([^<]+)</g)].map((m) => m[2]);

describe('busy marks of a player row (RK-46)', () => {
  it('second night of a back-to-back, 3rd game of the stretch', () => expect(chips('0022600137')).toEqual(['B2B 2', '4in6 · 3rd']));
  it('first night of a back-to-back', () => expect(chips('0022600129')).toEqual(['B2B 1', '4in6 · 2nd']));
  it('in the stretch only', () => expect(chips('0022600018')).toEqual(['4in6 · 4th']));
  it('long rest', () => expect(chips('0022600161')).toEqual(['2d+']));
  it('a normal game (one day of rest) and the first game of the season: no mark', () => {
    expect(chips('0022600177')).toEqual([]);
    expect(chips('0022600002')).toEqual([]);
  });
  it('the other pages keep their rest days', () => {
    expect(chips('0022600177', true)).toEqual(['1d']);
    expect(chips('0022600002', true)).toEqual(['opener']);
    expect(chips('0022600137', false)).toEqual(['B2B 2', '4in6 · 3rd']);
  });
});
