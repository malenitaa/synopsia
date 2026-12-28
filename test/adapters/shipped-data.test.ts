import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { readJsonFile } from '#adapters/json-file.ts';
import { asPopulation, type ReferencePopulation } from '#adapters/movielens/population.ts';
import type { RarityFile } from '#adapters/rarity-api/answer.ts';
import { readRarityResponse } from '#adapters/rarity-api/protocol.ts';
import { answerSimilar, type SimilarTable } from '#adapters/similar-api/answer.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { buildIndex, candidatesFor } from '#domain/film-recognition.ts';
import { en } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';
import { similarTags } from '#ui/similar-tags.ts';

describe('a JSON file that ships with the app', () => {
  it('is read the same compressed or plain', () => {
    const plain = new TextEncoder().encode('{"a":[1,2]}');
    expect(readJsonFile(plain)).toEqual({ a: [1, 2] });
    expect(readJsonFile(gzipSync(plain))).toEqual({ a: [1, 2] });
  });

  it('is null when the bytes are not JSON, so the app works without it', () => {
    expect(readJsonFile(new TextEncoder().encode('not json'))).toBeNull();
    expect(readJsonFile(Uint8Array.from([0x1f, 0x8b, 1, 2, 3]))).toBeNull();
  });
});

const shipped = <T>(path: string) => readJsonFile(readFileSync(path)) as T;

describe('the reference data in the repository', () => {
  it('has the population with everything the app needs fitted', () => {
    const reference = shipped<ReferencePopulation>('movielens/reference.json.gz');
    const population = asPopulation(reference);
    expect(population.taste).not.toBeNull();
    expect(population.compatibility).not.toBeNull();
    expect(population.pairs).toHaveLength(101);
    expect(reference.popular).toHaveLength(10_000);
    expect(reference.citation).toContain('https://doi.org/10.1145/2827872');
    // Aggregates only: two numbers per film.
    for (const film of Object.values(reference.films).slice(0, 500)) {
      expect(film).toHaveLength(2);
    }
  });

  it('has the similar films of every popular film, with the citation', () => {
    const reference = shipped<ReferencePopulation>('movielens/reference.json.gz');
    const similar = shipped<SimilarTable>('movielens/similar.json.gz');
    expect(similar.citation).toContain('https://doi.org/10.1145/2827872');
    expect(Object.keys(similar.films).sort()).toEqual([...(reference.popular ?? [])].sort());
  });

  it('has no similar film with the same tag twice, in either language', () => {
    const table = shipped<SimilarTable>('movielens/similar.json.gz');
    const labels = shipped<Record<string, string>>('catalog/labels.json.gz');
    const films = new Map(shipped<CatalogFilm[]>('catalog/films.json.gz').map((f) => [f.id, f]));
    const repeated = new Set<string>();
    let looked = 0;
    for (const id of Object.keys(table.films)) {
      const answer = answerSimilar(
        id,
        table,
        (x) => films.get(x),
        (x) => labels[x],
      );
      if (answer.status !== 200) continue;
      for (const { shared } of answer.body.similar) {
        looked++;
        for (const { similar } of [en, es]) {
          const texts = similarTags(shared, similar).map((tag) => tag.text);
          if (new Set(texts).size < texts.length) repeated.add(id);
        }
      }
    }
    expect(looked).toBeGreaterThan(100_000);
    expect(repeated.size).toBe(0);
  }, 30_000);

  it('has how many people rated three or more films of each director and cast member high, with its citation', () => {
    const rarity = shipped<RarityFile>('movielens/rarity.json.gz');
    expect(rarity.citation).toContain('https://doi.org/10.1145/2827872');
    expect(readRarityResponse(rarity)).not.toBeNull();
    expect(rarity.people).toBeGreaterThan(100_000);
    expect(Object.values(rarity.counts).every((n) => n >= rarity.minPeople)).toBe(true);
  });

  it('has the TMDB id of people with a name, so their photo can be shown', () => {
    const labels = shipped<Record<string, string>>('catalog/labels.json.gz');
    const people = shipped<Record<string, string>>('catalog/people.json.gz');
    expect(Object.keys(people).length).toBeGreaterThan(5_000);
    for (const [id, tmdb] of Object.entries(people)) {
      expect(id).toMatch(/^Q\d+$/);
      expect(tmdb).toMatch(/^\d+$/);
    }
    // Christopher Nolan, whose TMDB person id is 525.
    expect(labels.Q25191).toBe('Christopher Nolan');
    expect(people.Q25191).toBe('525');
  });

  it('recognizes films in cinemas now and the ones about to open, by the title each is known for', () => {
    const spanish = shipped<Record<string, string[]>>('catalog/spanish-titles.json.gz');
    const index = buildIndex(
      shipped<CatalogFilm[]>('catalog/films.json.gz').map((f) => ({
        ...f,
        otherTitles: [...f.otherTitles, ...(spanish[f.id] ?? [])],
      })),
    );
    for (const [title, year, id] of [
      ['Avengers: Doomsday', 2026, 'Q113244839'],
      ['Duna: parte tres', 2026, 'Q124714245'],
      ['Focker-in-Law', 2026, 'Q135713425'],
      // Wikidata types a film as a film project until it opens.
      ['Avengers: Secret Wars', 2027, 'Q113244842'],
    ] as const) {
      expect(
        candidatesFor(index, { title, year }).map((f) => f.id),
        title,
      ).toEqual([id]);
    }
  });

  it('recognizes films that Letterboxd names by their common or British title or that Wikidata types as anime', () => {
    const index = buildIndex(shipped<CatalogFilm[]>('catalog/films.json.gz'));
    for (const [title, year] of [
      ['The Empire Strikes Back', 1980],
      ['Return of the Jedi', 1983],
      ['Se7en', 1995],
      ['Twelve Monkeys', 1995],
      ['Kill Bill: Vol. 1', 2003],
      ['Spirited Away', 2001],
      ['Porco Rosso', 1992],
      ['The Boy in the Striped Pyjamas', 2008],
    ] as const) {
      expect(candidatesFor(index, { title, year }), `${title} (${year})`).toHaveLength(1);
    }
  });

  it('recognizes the films a wrong edit in Wikidata had taken away', () => {
    const catalog = shipped<CatalogFilm[]>('catalog/films.json.gz');
    const index = buildIndex(catalog);
    for (const [title, year, id] of [
      ['Companion', 2025, 'Q125933907'],
      ['Nightmare', 2000, 'Q387386'],
      ['Red Cliff', 2008, 'Q142338202'],
      ['Team Thor', 2016, 'Q50649511'],
      ['The First Temptation of Christ', 2019, 'Q76011036'],
    ] as const) {
      expect(
        candidatesFor(index, { title, year }).map((f) => f.id),
        title,
      ).toEqual([id]);
    }
    expect(catalog.find((f) => f.id === 'Q387386')?.title).toBe('Nightmare');
  });

  it('knows every film with a score, except the ones listed here with their reason', () => {
    const accepted = [
      // A film series in Wikidata now. The film is Q142338202, which gets its score when the
      // MovieLens files are rebuilt.
      'Q815606',
      // The Power of Nightmares, a television series.
      'Q924889',
    ];
    const known = new Set(shipped<CatalogFilm[]>('catalog/films.json.gz').map((f) => f.id));
    const { films } = shipped<ReferencePopulation>('movielens/reference.json.gz');
    expect(
      Object.keys(films)
        .filter((id) => !known.has(id))
        .sort(),
    ).toEqual(accepted);
  });

  it('has the names of people, genres and countries', () => {
    const labels = shipped<Record<string, string>>('catalog/labels.json.gz');
    expect(Object.keys(labels).length).toBeGreaterThan(10_000);
    expect(Object.keys(labels).every((id) => /^Q\d+$/.test(id))).toBe(true);
  });

  it('keeps what comes from MovieLens in a folder of its own, next to the conditions of its license', () => {
    expect(readdirSync('movielens').sort()).toEqual([
      'NOTICE.md',
      'rarity.json.gz',
      'reference.json.gz',
      'similar.json.gz',
    ]);
    const notice = readFileSync('movielens/NOTICE.md', 'utf8');
    expect(notice).toContain('The user may redistribute the data set, including transformations');
    expect(notice).toContain('may not use this information for any commercial');
    expect(notice).toContain('https://doi.org/10.1145/2827872');
    expect(notice).toContain('not under the license of the synopsia source code');
    // The dataset itself and the validation report stay out.
    expect(existsSync('movielens/ratings.csv')).toBe(false);
  });
});
