import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { asPopulation, type ReferencePopulation } from '#adapters/movielens/population.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { compareTaste } from '#domain/compare-taste.ts';
import { filmKey } from '#domain/history.ts';
import { en } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';
import { catalogFilm } from '../fakes/catalog.ts';
import { history } from '../fakes/histories.ts';

const reference: ReferencePopulation = JSON.parse(
  readFileSync('test/fixtures/population/reference.json', 'utf8'),
);
const population = asPopulation(reference);
const REFERENCE_FILMS = reference.reference.map((id) =>
  catalogFilm(id, id, 2000, { genres: [id.endsWith('1') ? 'Q-drama' : 'Q-horror'] }),
);

/** A history of rated films and where each one is in the catalog. */
function person(rated: [title: string, rating: number, genre: string][]) {
  const h = history(rated.map(([title, rating]) => [title, rating]));
  const films = new Map(
    rated.map(([title, , genre]) => [
      filmKey({ title, year: 2000 }),
      catalogFilm(`Q-${title}`, title, 2000, { genres: [genre] }),
    ]),
  );
  return { history: h, films };
}
const lovesDrama = (prefix: string) =>
  person(
    Array.from({ length: 20 }, (_, i): [string, number, string] =>
      i % 2 ? [`${prefix} drama ${i}`, 5, 'Q-drama'] : [`${prefix} horror ${i}`, 1, 'Q-horror'],
    ),
  );
const compare = (a: ReturnType<typeof person>, b: ReturnType<typeof person>, p = population) =>
  compareTaste(a.history, b.history, { a: a.films, b: b.films }, p, REFERENCE_FILMS);

describe('AC-54 · the compatibility is shown', () => {
  it('given two histories, when they are compared, then there is a compatibility with its interval and where the pair falls among pairs', () => {
    const me = lovesDrama('Shared');
    const result = compare(me, me);
    expect(result).not.toBeNull();
    const { compatibility, place } = result ?? {};
    expect(compatibility?.estimate).toBeGreaterThan(reference.summary.baseAgreement);
    expect(compatibility?.interval.low).toBeLessThan(compatibility?.estimate ?? 0);
    expect(compatibility?.interval.high).toBeGreaterThan(compatibility?.estimate ?? 1);
    expect(place?.estimate).toBeGreaterThan(0.5);
  });

  it('given two histories with no films in common, when they are compared, then the result comes from their taste profiles', () => {
    const alike = compare(lovesDrama('A'), lovesDrama('B'));
    expect(alike?.compatibility.estimate).toBeGreaterThan(0);
    expect(alike?.compatibility.interval.high).toBeGreaterThan(
      alike?.compatibility.interval.low ?? 1,
    );
  });

  it('given a population without fitted settings, when they are compared, then there is no compatibility to show', () => {
    const { taste: _taste, compatibility: _compatibility, ...unfittedFile } = reference;
    const unfitted = asPopulation(unfittedFile);
    expect(compare(lovesDrama('A'), lovesDrama('A'), unfitted)).toBeNull();
  });

  it('given a compatibility, when it is shown, then both languages give the percentage and its interval', () => {
    expect(en.compare.compatibilityValue(0.584)).toBe('58%');
    expect(es.compare.compatibilityValue(0.584)).toBe('58 %');
    expect(en.compare.compatibilityInterval(0.431, 0.724)).toBe('90% interval: 43% to 72%.');
    expect(es.compare.compatibilityInterval(0.431, 0.724)).toBe(
      'Intervalo del 90 %: del 43 % al 72 %.',
    );
    for (const t of [en, es]) {
      expect(t.compare.compatibilityHeading).not.toBe('');
      expect(t.compare.compatibilityMeaning).not.toBe('');
      expect(t.compare.compatibilityLoading).not.toBe('');
      expect(t.compare.compatibilityUnavailable).not.toBe('');
    }
  });
});
