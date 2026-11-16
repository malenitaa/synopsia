import { describe, expect, it } from 'vitest';
import { pickFromWatchlists } from '#domain/group-watchlist.ts';
import type { Film } from '#domain/history.ts';
import { en } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';
import { groupErrorMessage } from '#ui/messages.ts';

const film = (title: string, year: number | null = 2000): Film => ({ title, year });
const titles = (...names: string[]) => names.map((name) => film(name));

describe('AC-45 · Group Watchlist Picker', () => {
  it('given 2 to 6 profile codes, when what to watch is asked for, then the films the most people have on their watchlist come out, ordered by how many', () => {
    const r = pickFromWatchlists([
      titles('Everyone', 'Three of us', 'Two of us', 'Only mine'),
      titles('Everyone', 'Three of us', 'Two of us'),
      titles('Three of us', 'Everyone', 'Only theirs'),
      titles('Everyone'),
    ]);
    expect(r).toEqual({
      ok: true,
      value: [
        { film: film('Everyone'), people: 4 },
        { film: film('Three of us'), people: 3 },
        { film: film('Two of us'), people: 2 },
      ],
    });
  });

  it('given films on the same number of watchlists, when they are ordered, then they go by title so the order does not jump around', () => {
    const r = pickFromWatchlists([titles('Zeta', 'Alfa', 'Mu'), titles('Mu', 'Zeta', 'Alfa')]);
    expect(r.ok && r.value.map((p) => p.film.title)).toEqual(['Alfa', 'Mu', 'Zeta']);
  });

  it('given a film that is twice on one watchlist, when it is counted, then that person counts once', () => {
    const r = pickFromWatchlists([titles('Twice', 'Twice'), titles('Other')]);
    expect(r).toEqual({ ok: true, value: [] });
  });

  it('given the same title with another year, when it is counted, then they are different films', () => {
    const r = pickFromWatchlists([[film('Suspiro', 1977)], [film('Suspiro', 2018)]]);
    expect(r).toEqual({ ok: true, value: [] });
  });

  it('given 6 watchlists, when what to watch is asked for, then it works', () => {
    const r = pickFromWatchlists(Array.from({ length: 6 }, () => titles('Everyone')));
    expect(r).toEqual({ ok: true, value: [{ film: film('Everyone'), people: 6 }] });
  });

  it('given 1 or 7 codes, when what to watch is asked for, then the error explains the limit', () => {
    for (const people of [0, 1, 7]) {
      const r = pickFromWatchlists(Array.from({ length: people }, () => titles('Everyone')));
      expect(r).toEqual({ ok: false, error: { kind: 'group-size', min: 2, max: 6, people } });
      if (r.ok) continue;
      for (const t of [en, es]) {
        const message = groupErrorMessage(t, r.error);
        expect(message).toContain('2');
        expect(message).toContain('6');
      }
    }
  });
});
