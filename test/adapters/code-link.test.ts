import { describe, expect, it } from 'vitest';
import { codeInFragment, codeLink } from '#adapters/profile-code/link.ts';
import { buildCode, openCode } from '#adapters/profile-code/profile-code.ts';
import { history } from '../fakes/histories.ts';

describe('the profile code as a link', () => {
  it('given a code, when it travels as a link and comes back, then it opens to the same history', () => {
    const mine = history([
      ['Film A', 4.5, { year: 2001, liked: true }],
      ['Película Ñ', null, { year: 1999, rewatches: 2 }],
    ]);
    mine.watchlist = [{ title: 'Film C', year: null }];
    const code = buildCode(mine, 'history');
    const link = codeLink('https://synopsia.example', code);

    const back = codeInFragment(new URL(link).hash);
    expect(back).toBe(code);
    const opened = openCode(back ?? '');
    expect(opened.ok && opened.value.history).toEqual(mine);
  });

  it('given a link, then the code is after the #, the part of an address a browser never sends', () => {
    const link = new URL(codeLink('https://synopsia.example', 'synopsia1.abc'));
    expect(link.pathname).toBe('/compare');
    expect(link.search).toBe('');
    expect(link.hash).toBe('#code=synopsia1.abc');
  });

  it('given an address with no code after the #, then there is no code', () => {
    expect(codeInFragment('')).toBeNull();
    expect(codeInFragment('#')).toBeNull();
    expect(codeInFragment('#section')).toBeNull();
    expect(codeInFragment('#code=')).toBeNull();
  });
});
