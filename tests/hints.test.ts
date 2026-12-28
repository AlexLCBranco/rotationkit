// RK-56: the hint box's words (src/app/hints.ts). The walk over the real pages is e2e/private-hints.spec.ts.

import { describe, expect, it } from 'vitest';
import { clickLine, hintText, linkClick, sortClick, splitTitle } from '../src/app/hints.ts';
import { boxScoreUrl } from '../src/app/gameLinks.ts';

const click = (...a: Parameters<typeof linkClick>) => clickLine(linkClick(...a));

describe('what a click does', () => {
  it('a game link, its 4th quarter, the newest game', () => {
    expect(click('/game/0022600092?t=MIA')).toBe("Click: open this game's rotation chart");
    expect(click('#/game/0022600092')).toBe("Click: open this game's rotation chart");
    expect(click('/q4/0022600092?t=MIA')).toBe("Click: open this game's 4th quarter");
    expect(click('/game/latest?t=MIA')).toBe("Click: open the newest Miami Heat game's rotation chart");
  });
  it('a player link says his full name', () => {
    expect(click('/player/MIA/1628389?s=2026-27', 'Bam Adebayo', 'Adebayo')).toBe("Click: go to Bam Adebayo's page");
    expect(click('/player/MIA/1628389')).toBe("Click: go to this player's page");
  });
  it('teams and the other pages', () => {
    expect(click('/team/MIA?s=2026-27')).toBe('Click: go to the Miami Heat page');
    expect(click('/team/MIA?vs=CHI')).toBe('Click: see Miami Heat next to Chicago Bulls');
    expect(click('/')).toBe('Click: go to Home');
    expect(click('/?date=2026-12-23')).toBe('Click: see all games of Dec 23, 2026');
    expect(click('/q4rest?pl=MIA-1628389')).toBe('Click: see these games');
    expect(click('/help?sec=usg')).toBe('Click: read the answer in “How to read this”');
    expect(click('#help-usg', undefined, 'What is USG%?')).toBe('Click: go down to “What is USG%?”');
  });
  it('a link that leaves the site names it and says "in a new tab"', () => {
    expect(click(boxScoreUrl({ date: '2026-12-23', away: 'CHI', home: 'MIA' }, 'https://hoopsjunkie.io')!)).toBe('Click: open the box score on Hoops Junkie in a new tab');
    expect(click('https://example.com/x')).toBe('Click: open example.com in a new tab');
  });
  it('a sort head, in whole words', () => {
    expect(clickLine(sortClick('MIN'))).toBe('Click: sort by minutes');
    expect(clickLine(sortClick('USG%'))).toBe('Click: sort by USG%');
  });
});

describe('a title', () => {
  it('its "do this" sentence becomes the click line, the rest says what it is', () => {
    expect(splitTitle('Show the game list')).toEqual({ what: '', does: 'show the game list' });
    expect(splitTitle('Click to add this player to the pick')).toEqual({ what: '', does: 'add this player to the pick' });
    expect(splitTitle("MIA 98, CHI 101. Open this game's rotation chart")).toEqual({ what: 'MIA 98, CHI 101.', does: "open this game's rotation chart" });
    expect(splitTitle('Dec 23 vs CHI — open the game')).toEqual({ what: 'Dec 23 vs CHI', does: null });
    expect(splitTitle('Played 32:10.\nWon by 3')).toEqual({ what: 'Played 32:10.\nWon by 3', does: null });
  });
  it('the click is always the last line', () => {
    expect(hintText({ by: null, what: 'Dec 23 vs CHI · L 98-101', click: "open this game's rotation chart" })).toBe("Dec 23 vs CHI · L 98-101\nClick: open this game's rotation chart");
    expect(hintText({ by: null, what: 'Home team', click: null })).toBe('Home team');
  });
});
