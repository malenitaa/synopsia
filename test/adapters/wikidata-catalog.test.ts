import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildCatalog, type SetAnswers, spanishTitlesFrom } from '#adapters/wikidata/catalog.ts';
import { withCorrections } from '#adapters/wikidata/corrections.ts';
import {
  attributeQuery,
  type FilmSet,
  filmSets,
  filmsQuery,
  spanishTitlesQuery,
  titlesQuery,
} from '#adapters/wikidata/queries.ts';
import { ATTRIBUTES } from '#domain/catalog.ts';

// Answers recorded from the Wikidata query service for four films, with the production queries.
// Three of them only have a multilingual label; one has an English label.
const recorded = (name: string) => readFileSync(`test/fixtures/wikidata/${name}.csv`, 'utf8');
const RECORDED: SetAnswers = {
  films: recorded('films'),
  titles: recorded('titles'),
  attributes: {
    directors: recorded('directors'),
    cast: recorded('cast'),
    countries: recorded('countries'),
    composers: recorded('composers'),
    genres: recorded('genres'),
  },
};

const NO_PAIRS = 'f,v\r\n';
const answers = (films: string): SetAnswers => ({
  films,
  titles: NO_PAIRS,
  attributes: {
    directors: NO_PAIRS,
    cast: NO_PAIRS,
    countries: NO_PAIRS,
    composers: NO_PAIRS,
    genres: NO_PAIRS,
  },
});
const HEADER = 'f,label,any,year,imdb,tmdb\r\n';
const ENTITY = 'http://www.wikidata.org/entity/';

describe('Wikidata catalog', () => {
  it('keeps the films that only have a multilingual label', () => {
    const { films, summary } = buildCatalog([RECORDED]);
    expect(films.map((f) => f.title).sort()).toEqual([
      'Forrest Gump',
      'Star Wars: Episode III – Revenge of the Sith',
      'The Godfather',
      'Titanic',
    ]);
    expect(summary.titledByMulOnly).toBe(3);
    expect(summary.withoutTitle).toBe(0);
  });

  it('reads the year, the ids and the attributes of a film', () => {
    const titanic = buildCatalog([RECORDED]).films.find((f) => f.id === 'Q44578');
    expect(titanic).toMatchObject({
      title: 'Titanic',
      year: 1997,
      imdbId: 'tt0120338',
      tmdbId: '597',
      directors: ['Q42574'],
      composers: ['Q106221'],
    });
    expect(titanic?.countries).toContain('Q30');
    expect(titanic?.cast.length).toBeGreaterThan(10);
    expect(titanic?.genres.length).toBeGreaterThan(0);
  });

  it('keeps the other titles of a film and leaves out its own', () => {
    const starWars = buildCatalog([RECORDED]).films.find((f) => f.id === 'Q42051');
    expect(starWars?.otherTitles).toContain('Star Wars Episode III');
    expect(starWars?.otherTitles).not.toContain(starWars?.title);
    const titanic = buildCatalog([RECORDED]).films.find((f) => f.id === 'Q44578');
    expect(titanic?.otherTitles).toEqual([]);
  });

  it('counts how many films have each thing', () => {
    expect(buildCatalog([RECORDED]).summary).toEqual({
      films: 4,
      withYear: 4,
      withImdbId: 4,
      withTmdbId: 4,
      titledByMulOnly: 3,
      withoutTitle: 0,
      withAttribute: { directors: 4, cast: 4, countries: 4, composers: 4, genres: 4 },
    });
  });

  it('keeps once a film that shows up in two sets', () => {
    expect(buildCatalog([RECORDED, RECORDED])).toEqual(buildCatalog([RECORDED]));
  });

  it('writes films and lists in a stable order', () => {
    const { films } = buildCatalog([RECORDED]);
    expect(films.map((f) => f.id)).toEqual(['Q42051', 'Q44578', 'Q47703', 'Q134773']);
    for (const film of films) {
      for (const attribute of ATTRIBUTES) {
        expect(film[attribute]).toEqual([...film[attribute]].sort());
      }
    }
  });

  it('leaves out and counts a film with no title, and accepts one with no year or ids', () => {
    const { films, summary } = buildCatalog([
      answers(`${HEADER}${ENTITY}Q1,,,2001,tt1,1\r\n${ENTITY}Q2,Only a title,,,,\r\n`),
    ]);
    expect(summary.withoutTitle).toBe(1);
    expect(films).toEqual([
      {
        id: 'Q2',
        title: 'Only a title',
        otherTitles: [],
        year: null,
        imdbId: null,
        tmdbId: null,
        directors: [],
        cast: [],
        countries: [],
        composers: [],
        genres: [],
      },
    ]);
  });

  it('reads a title with commas and quotes', () => {
    const { films } = buildCatalog([
      answers(`${HEADER}${ENTITY}Q3,"Me, ""Myself"" and I",,1999,,\r\n`),
    ]);
    expect(films[0]?.title).toBe('Me, "Myself" and I');
  });

  it('stops with a clear error when the service answers something else', () => {
    expect(() => buildCatalog([answers('<html>Too many requests</html>')])).toThrow(
      'films: missing columns f, label, any, year, imdb, tmdb',
    );
  });
});

describe('Spanish titles', () => {
  const films = [
    { id: 'Q1', title: 'Undertow', otherTitles: ['Mar de fondo'] },
    { id: 'Q2', title: 'White Noise Again', otherTitles: [] },
  ].map((f) => ({
    ...f,
    year: 2026,
    imdbId: null,
    tmdbId: null,
    directors: [],
    cast: [],
    countries: [],
    composers: [],
    genres: [],
  }));
  const csv = [
    'f,v',
    'http://www.wikidata.org/entity/Q1,Mar de fondo',
    'http://www.wikidata.org/entity/Q2,Ruido blanco',
    'http://www.wikidata.org/entity/Q2,Ruido blanco otra vez',
    'http://www.wikidata.org/entity/Q3,Una película que no está',
  ].join('\r\n');

  it('keep apart only the titles a film does not already have, of films in the catalog', () => {
    expect(spanishTitlesFrom([csv, csv], films)).toEqual({
      Q2: ['Ruido blanco', 'Ruido blanco otra vez'],
    });
  });
});

describe('Wikidata queries', () => {
  const set: FilmSet = { class: 'Q11424', minSitelinks: 10, maxSitelinks: 11 };

  it('ask for English and multilingual labels', () => {
    expect(filmsQuery(set)).toContain("LANG(?en) = 'en'");
    expect(filmsQuery(set)).toContain("LANG(?mul) = 'mul'");
  });

  it('ask for each attribute by its property and skip values that are not items', () => {
    expect(attributeQuery(set, 'directors')).toContain('wdt:P57 ?v');
    expect(attributeQuery(set, 'cast')).toContain('wdt:P161 ?v');
    expect(attributeQuery(set, 'countries')).toContain('wdt:P495 ?v');
    expect(attributeQuery(set, 'composers')).toContain('wdt:P86 ?v');
    expect(attributeQuery(set, 'genres')).toContain('wdt:P136 ?v');
    expect(attributeQuery(set, 'cast')).toContain('isIRI(?v)');
    expect(titlesQuery(set)).toContain('wdt:P1476 ?v');
  });

  it('ask for the English and multilingual aliases too, since sites such as Letterboxd use a film’s common title', () => {
    // "The Empire Strikes Back" and "Se7en" are aliases on Wikidata, not labels or titles.
    expect(titlesQuery(set)).toContain('skos:altLabel ?v');
    expect(titlesQuery(set)).toContain("LANG(?v) IN ('en', 'mul')");
  });

  it('ask for the British and Canadian labels too, since Letterboxd spells some titles the British way', () => {
    // Wikidata labels "The Boy in the Striped Pajamas" in "en" and "Pyjamas" only in "en-gb".
    expect(titlesQuery(set)).toContain('rdfs:label ?v');
    expect(titlesQuery(set)).toContain("LANG(?v) IN ('en-gb', 'en-ca')");
  });

  it('ask for the Spanish label and aliases apart, since the Buenos Aires cinemas give only that title', () => {
    expect(spanishTitlesQuery(set)).toContain('rdfs:label ?v');
    expect(spanishTitlesQuery(set)).toContain('skos:altLabel ?v');
    expect(spanishTitlesQuery(set)).toContain("LANG(?v) IN ('es', 'es-419')");
  });

  it('cover every film with 5 or more sitelinks, with no gap and no overlap', () => {
    const ranges = filmSets(2026)
      .filter((s) => s.class === 'Q11424' && s.year === undefined)
      .map((s) => [s.minSitelinks, s.maxSitelinks] as const)
      .sort((a, b) => a[0] - b[0]);
    expect(ranges[0]?.[0]).toBe(5);
    for (let i = 1; i < ranges.length; i++) {
      expect(ranges[i]?.[0]).toBe((ranges[i - 1]?.[1] ?? 0) + 1);
    }
    expect(ranges.at(-1)?.[1]).toBeGreaterThanOrEqual(9999);
  });

  it('add the films of the last 5 years with 2 to 4 sitelinks', () => {
    const recent = filmSets(2026).filter((s) => s.year !== undefined);
    expect(recent.map((s) => s.year)).toEqual([2022, 2023, 2024, 2025, 2026]);
    for (const s of recent) expect([s.minSitelinks, s.maxSitelinks]).toEqual([2, 4]);
    expect(filmsQuery(recent[0] as FilmSet)).toContain('YEAR(?released) = 2022');
  });

  it('add animated, television, short, silent, anime and animated feature films, which Wikidata types as only that, and the ones not released yet', () => {
    const classes = new Set(filmSets(2026).map((s) => s.class));
    expect([...classes].sort()).toEqual([
      'Q11424',
      'Q18011172',
      'Q202866',
      'Q20650540',
      'Q226730',
      'Q24862',
      'Q29168811',
      'Q506240',
    ]);
  });
});

describe('what the catalog keeps right by hand', () => {
  it('asks for a film by its id, whatever its class and its number of articles', () => {
    for (const query of [
      filmsQuery({ ids: ['Q1', 'Q2'] }),
      titlesQuery({ ids: ['Q1', 'Q2'] }),
      spanishTitlesQuery({ ids: ['Q1', 'Q2'] }),
      attributeQuery({ ids: ['Q1', 'Q2'] }, 'cast'),
    ]) {
      expect(query).toContain('VALUES ?f { wd:Q1 wd:Q2 }');
      expect(query).not.toContain('sitelinks');
      expect(query).not.toContain('wdt:P31');
    }
  });

  it('replaces only what the correction names, only in its film', () => {
    const { films } = buildCatalog([RECORDED]);
    const corrected = withCorrections(films, { Q44578: { year: 1998 } });
    expect(corrected).toEqual(films.map((f) => (f.id === 'Q44578' ? { ...f, year: 1998 } : f)));
  });
});
