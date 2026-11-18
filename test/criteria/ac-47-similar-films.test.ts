import { describe, expect, it } from 'vitest';
import { searchFilms, sharedAttributes, similarFilms } from '#domain/similar-films.ts';
import { en } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';
import { catalogFilm } from '../fakes/catalog.ts';

const kurosawa = (id: string, title: string, year: number, cast: string[]) =>
  catalogFilm(id, title, year, {
    directors: ['Q-kurosawa'],
    cast,
    countries: ['Q-japan'],
    genres: ['Q-jidaigeki', 'Q-drama'],
  });
const SEVEN = kurosawa('Q-seven', 'Seven Samurai', 1954, ['Q-mifune', 'Q-shimura']);
const YOJIMBO = kurosawa('Q-yojimbo', 'Yojimbo', 1961, ['Q-mifune']);
const WESTERN = catalogFilm('Q-western', 'The Magnificent Seven', 1960, {
  countries: ['Q-usa'],
  genres: ['Q-western'],
});
const CATALOG = new Map([SEVEN, YOJIMBO, WESTERN].map((f) => [f.id, f]));

describe('AC-47 · Find Similar Films', () => {
  it('given a film from the catalog, when similar ones are asked for, then they come out ordered by similarity, each with the reason why', () => {
    const found = similarFilms(
      SEVEN,
      [
        ['Q-western', 0.21, 900, 0.7],
        ['Q-yojimbo', 0.39, 3865, 0.88],
        ['Q-missing', 0.5, 100, 0.9],
      ],
      (id) => CATALOG.get(id),
    );
    // Most similar first; a film the catalog does not have is left out.
    expect(found.map((s) => s.film.id)).toEqual(['Q-yojimbo', 'Q-western']);
    const [yojimbo] = found;
    expect(yojimbo).toMatchObject({ raters: 3865, agreed: 0.88 });
    expect(yojimbo?.shared).toEqual([
      { kind: 'directors', id: 'Q-kurosawa' },
      { kind: 'cast', id: 'Q-mifune' },
      { kind: 'genres', id: 'Q-jidaigeki' },
      { kind: 'genres', id: 'Q-drama' },
      { kind: 'countries', id: 'Q-japan' },
    ]);
    // Nothing in common but the people who rated both: that is the reason then.
    expect(found[1]?.shared).toEqual([]);
  });

  it('given two films of the same decade, when the reason is given, then it says so', () => {
    expect(sharedAttributes(YOJIMBO, WESTERN)).toEqual([{ kind: 'decades', id: '1960' }]);
  });

  it('given part of a title, when a film is searched, then the films whose title has it come out, the ones that start with it first', () => {
    const pool = [WESTERN, YOJIMBO, SEVEN];
    expect(searchFilms(pool, 'seven', 10).map((f) => f.id)).toEqual(['Q-seven', 'Q-western']);
    expect(searchFilms(pool, 'SEVEN samurái', 10).map((f) => f.id)).toEqual(['Q-seven']);
    expect(searchFilms(pool, ' ', 10)).toEqual([]);
    expect(searchFilms(pool, 'e', 1)).toHaveLength(1);
  });

  it('given a reason, when it is shown, then both languages say it in words', () => {
    expect(en.similar.ratedBoth(3865, 0.88)).toBe(
      '3,865 people rated both, and 88% of them liked or disliked both.',
    );
    expect(es.similar.ratedBoth(3865, 0.88)).toBe(
      '3.865 personas puntuaron las dos, y al 88 % le gustaron o no le gustaron las dos.',
    );
    expect(en.similar.shared('directors', 'Akira Kurosawa')).toBe('Directed by Akira Kurosawa');
    expect(es.similar.shared('cast', 'Toshirō Mifune', 'Takashi Shimura')).toBe(
      'Con Toshirō Mifune y Takashi Shimura',
    );
    expect(en.similar.shared('decades', '1960')).toBe('Both from the 1960s');
  });
});
