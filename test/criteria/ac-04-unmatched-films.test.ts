import { describe, expect, it } from 'vitest';
import {
  buildIndex,
  candidatesFor,
  normalizeTitle,
  recognizeHistory,
} from '#domain/film-recognition.ts';
import type { Film } from '#domain/history.ts';
import { catalogFilm, fakeCatalog } from '../fakes/catalog.ts';
import { history } from '../fakes/histories.ts';

const film = (title: string, year: number | null): Film => ({ title, year });

const CATALOG = [
  catalogFilm('Q1', 'The Lighthouse of the South', 2019, { directors: ['Q900'] }),
  catalogFilm('Q2', 'Sighs', 1977),
  catalogFilm('Q3', 'Sighs', 2018),
  catalogFilm('Q4', 'Wild Tales', 2014, { otherTitles: ['Relatos salvajes'] }),
  catalogFilm('Q5', 'Twins', 1999),
  catalogFilm('Q6', 'Twins', 1999),
  catalogFilm('Q7', 'Festival Darling', 2020),
  catalogFilm('Q8', 'No Year Known', null),
  catalogFilm('Q9', 'Amélie & the Café: Part II', 2001),
];

async function recognize(watched: Film[], watchlist: Film[] = []) {
  const h = {
    ...history(watched.map((f) => [f.title, 4, { year: f.year }])),
    watchlist,
  };
  const r = await recognizeHistory(h, fakeCatalog(CATALOG));
  if (!r.ok) throw new Error('the fake catalog cannot fail');
  return r.value;
}

describe('AC-04 · unmatched films', () => {
  it('given films that are not in the catalog, when the import ends, then the result lists how many and which ones were left out', async () => {
    const r = await recognize(
      [film('The Lighthouse of the South', 2019), film('Nobody Filmed This', 2021)],
      [film('Wild Tales', 2014), film('Also Missing', 1950)],
    );
    expect(r.recognized.map((x) => [x.film.title, x.catalog.id])).toEqual([
      ['The Lighthouse of the South', 'Q1'],
      ['Wild Tales', 'Q4'],
    ]);
    expect(r.unrecognized).toEqual([film('Nobody Filmed This', 2021), film('Also Missing', 1950)]);
    expect(r.ambiguous).toEqual([]);
  });

  it('given a recognized film, when the import ends, then it comes with the attributes of the catalog', async () => {
    const r = await recognize([film('The Lighthouse of the South', 2019)]);
    expect(r.recognized[0]?.catalog.directors).toEqual(['Q900']);
  });

  it('given the same title in two years, when it is looked up, then the year decides', async () => {
    const r = await recognize([film('Sighs', 1977), film('Sighs', 2018)]);
    expect(r.recognized.map((x) => x.catalog.id)).toEqual(['Q2', 'Q3']);
  });

  it('given two catalog films with the same title and year, when it is looked up, then it is set aside as ambiguous and not guessed', async () => {
    const r = await recognize([film('Twins', 1999)]);
    expect(r.recognized).toEqual([]);
    expect(r.ambiguous).toEqual([film('Twins', 1999)]);
    expect(r.unrecognized).toEqual([]);
  });

  it('given a film known by its original title, when it is looked up, then it is recognized', async () => {
    const r = await recognize([film('Relatos salvajes', 2014)]);
    expect(r.recognized.map((x) => x.catalog.id)).toEqual(['Q4']);
  });

  it('given a title written with other capitals, accents or punctuation, when it is looked up, then it is recognized', async () => {
    const r = await recognize([film('amelie and the cafe - part ii', 2001)]);
    expect(r.recognized.map((x) => x.catalog.id)).toEqual(['Q9']);
    expect(normalizeTitle('  Amélie & the Café: Part II ')).toBe('amelie and the cafe part ii');
  });

  it('given a year that is off by one, when there is a single film with that title next to it, then it is recognized', async () => {
    const r = await recognize([film('Festival Darling', 2021), film('Festival Darling', 2019)]);
    expect(r.recognized.map((x) => x.catalog.id)).toEqual(['Q7', 'Q7']);
  });

  it('given a year that is off by one and two films to choose from, when it is looked up, then it is not recognized', () => {
    const index = buildIndex([
      catalogFilm('Q20', 'Remake', 2000),
      catalogFilm('Q21', 'Remake', 2002),
    ]);
    expect(candidatesFor(index, film('Remake', 2001))).toEqual([]);
  });

  it('given a year that is off by two, when it is looked up, then it is not recognized', async () => {
    const r = await recognize([film('Festival Darling', 2022)]);
    expect(r.unrecognized).toEqual([film('Festival Darling', 2022)]);
  });

  it('given a film without a year, when a single catalog film has that title, then it is recognized', async () => {
    const r = await recognize([
      film('Wild Tales', null),
      film('Sighs', null),
      film('No Year Known', null),
    ]);
    expect(r.recognized.map((x) => x.catalog.id)).toEqual(['Q4', 'Q8']);
    expect(r.unrecognized).toEqual([film('Sighs', null)]);
  });

  it('given a film that is both watched and on the watchlist, when the import ends, then it is looked up once', async () => {
    const r = await recognize([film('Wild Tales', 2014)], [film('Wild Tales', 2014)]);
    expect(r.recognized).toHaveLength(1);
  });

  it('given an empty history, when the import ends, then nothing is asked and nothing is left out', async () => {
    const r = await recognize([]);
    expect(r).toEqual({ recognized: [], ambiguous: [], unrecognized: [] });
  });
});
