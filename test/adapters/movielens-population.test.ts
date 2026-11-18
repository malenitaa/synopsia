import { describe, expect, it } from 'vitest';
import {
  asPopulation,
  filmsByMovieId,
  type PersonRating,
  peopleFrom,
  populationBuilder,
} from '#adapters/movielens/population.ts';
import { seededRandom } from '#adapters/random/seeded-random.ts';
import { divisiveness, filmInPopulation } from '#domain/population.ts';
import { PROTOTYPE_TASTE } from '../fakes/population.ts';

const OPTIONS = {
  shrinkage: 4,
  minRatings: 2,
  sample: 100,
  minInCommon: 1,
  heldOutShare: 0,
  referenceFilms: 3,
  popularFilms: 4,
};

// Everyone here gives two 5s and two 1s, so on their own scale every rating is +1 or -1.
// A is liked by all, B by none, and C and D split the two kinds of people.
const person = (c: number, d: number, extra: PersonRating[] = []): PersonRating[] => [
  { film: 'A', rating: 5 },
  { film: 'B', rating: 1 },
  { film: 'C', rating: c },
  { film: 'D', rating: d },
  ...extra,
];
const PEOPLE = [person(5, 1), person(5, 1), person(1, 5), person(1, 5)];

function build(people: PersonRating[][], options = OPTIONS, seed = 7) {
  const builder = populationBuilder(seededRandom(seed), options);
  for (const ratings of people) builder.addPerson(ratings);
  return builder.build();
}

describe('the reference population built from ratings', () => {
  const reference = build(PEOPLE);
  const TYPICAL = Math.sqrt(10 / 16);

  it('gives each film its general score on the raters own scale, pulled toward zero', () => {
    // Four ratings of +1 and a shrinkage worth four ratings: 4 / (4 + 4).
    expect(reference.films.A).toEqual([0.5, expect.any(Number)]);
    expect(reference.films.B?.[0]).toBe(-0.5);
    expect(reference.films.C?.[0]).toBe(0);
  });

  it('gives each film its spread, pulled toward the typical one', () => {
    expect(reference.summary.typicalSpread).toBeCloseTo(TYPICAL, 4);
    expect(reference.films.A?.[1]).toBeCloseTo(Math.sqrt((1 + 4 * TYPICAL ** 2) / 8), 3);
    expect(reference.films.C?.[1]).toBeCloseTo(Math.sqrt((4 + 4 * TYPICAL ** 2) / 8), 3);
    // The film that splits people is more spread than the one everybody likes.
    expect(reference.films.C?.[1]).toBeGreaterThan(reference.films.A?.[1] ?? 0);
  });

  it('gives the share of films in common on which pairs agree, weighted by how much each film splits people', () => {
    const a = Math.sqrt(3.5 / 8) / TYPICAL;
    const c = Math.sqrt(6.5 / 8) / TYPICAL;
    // Two pairs of the same kind agree on everything; four mixed pairs only on A and B.
    const agreed = 2 * (2 * a + 2 * c) + 4 * (2 * a);
    const total = 6 * (2 * a + 2 * c);
    expect(reference.summary.baseAgreement).toBeCloseTo(agreed / total, 3);
    expect(reference.summary.pairs).toBe(6);
  });

  it('counts people, ratings and the ratings of films in the catalog', () => {
    const withUnknown = build([
      ...PEOPLE,
      [
        { film: 'A', rating: 5 },
        { film: null, rating: 1 },
      ],
    ]);
    expect(withUnknown.summary).toMatchObject({ people: 5, ratings: 18, matchedRatings: 17 });
    // The film outside the catalog still sets that person's scale: their 5 is above their mean.
    expect(withUnknown.films.A?.[0]).toBeCloseTo(5 / 9, 3);
  });

  it('leaves out a film with too few ratings, so no single rating can be read back', () => {
    const withRare = build([person(5, 1, [{ film: 'RARE', rating: 5 }]), ...PEOPLE.slice(1)]);
    expect(withRare.films.RARE).toBeUndefined();
    expect(Object.keys(withRare.films).sort()).toEqual(['A', 'B', 'C', 'D']);
    expect(withRare.summary.films).toBe(4);
  });

  it('carries only aggregates: two numbers per film and the totals', () => {
    expect(Object.keys(reference).sort()).toEqual([
      'citation',
      'films',
      'popular',
      'reference',
      'source',
      'summary',
    ]);
    for (const film of Object.values(reference.films)) {
      expect(film).toHaveLength(2);
    }
    for (const value of Object.values(reference.summary)) {
      expect(typeof value).toBe('number');
    }
    expect(reference.citation).toContain('https://doi.org/10.1145/2827872');
  });

  it('skips a person who rates everything the same: there is nothing to tell apart', () => {
    const flat = [
      { film: 'A', rating: 3 },
      { film: 'B', rating: 3 },
    ];
    const withFlat = build([...PEOPLE, flat]);
    expect(withFlat.summary.people).toBe(4);
    expect(withFlat.films).toEqual(reference.films);
  });

  it('writes the same file on two runs over the same ratings, also when it samples people', () => {
    const many = Array.from({ length: 40 }, (_, i) => person(i % 3 === 0 ? 5 : 1, i % 2 ? 5 : 1));
    const sampling = { ...OPTIONS, sample: 10 };
    expect(JSON.stringify(build(many, sampling))).toBe(JSON.stringify(build(many, sampling)));
    // Ten people sampled: at most 45 pairs.
    expect(build(many, sampling).summary.pairs).toBeLessThanOrEqual(45);
  });

  it('refuses to give a base rate when no pair has enough films in common', () => {
    expect(() => build(PEOPLE, { ...OPTIONS, minInCommon: 5 })).toThrow(/in common/);
  });

  it('holds out part of the ratings of some people, and those never reach the film scores', () => {
    const many = Array.from({ length: 30 }, (_, i) => person(i % 2 ? 5 : 1, i % 2 ? 1 : 5));
    const builder = populationBuilder(seededRandom(3), { ...OPTIONS, heldOutShare: 1 });
    for (const ratings of many) builder.addPerson(ratings);
    const built = builder.build();
    const held = builder.heldOut();
    // Someone whose ratings outside the test are all the same tells nothing apart and is left out.
    expect(held.length).toBe(built.summary.people);
    expect(held.length).toBeGreaterThan(20);
    const seen = held.reduce((sum, p) => sum + p.seen.length, 0);
    const kept = held.reduce((sum, p) => sum + p.validation.length + p.test.length, 0);
    expect(seen + kept).toBe(held.length * 4);
    expect(kept).toBeGreaterThan(0);
    expect(built.summary).toMatchObject({
      matchedRatings: seen,
      heldOutPeople: held.length,
      heldOutRatings: kept,
    });
    for (const p of held) {
      // Each person's scale comes from what is not kept for the test.
      const known = [...p.seen, ...p.validation].map((r) => r.value);
      if (new Set(known).size < 2) continue;
      const mean = known.reduce((sum, v) => sum + v, 0) / known.length;
      expect(mean).toBeCloseTo(0, 9);
    }
  });

  it('holds nobody out when the share is zero', () => {
    const builder = populationBuilder(seededRandom(7), OPTIONS);
    for (const ratings of PEOPLE) builder.addPerson(ratings);
    expect(builder.heldOut()).toEqual([]);
    expect(builder.build().summary).toMatchObject({ heldOutPeople: 0, heldOutRatings: 0 });
  });

  it('names the most rated films to recommend from, at most as many as asked', () => {
    const withMore = build([
      ...PEOPLE,
      person(5, 1, [{ film: 'E', rating: 5 }]),
      person(1, 5, [{ film: 'E', rating: 1 }]),
    ]);
    expect(withMore.popular).toEqual(['A', 'B', 'C', 'D']);
  });

  it('names the most rated films for comparing profiles, at most as many as asked', () => {
    const withMore = build([
      ...PEOPLE,
      person(5, 1, [{ film: 'E', rating: 5 }]),
      person(1, 5, [{ film: 'E', rating: 1 }]),
    ]);
    // A to D have six ratings each and E has two: ties go by id.
    expect(withMore.reference).toEqual(['A', 'B', 'C']);
  });

  it('builds the table of pairs from the films in common of each sampled pair', () => {
    const builder = populationBuilder(seededRandom(7), OPTIONS);
    for (const ratings of PEOPLE) builder.addPerson(ratings);
    builder.build();
    const table = builder.tableOfPairs({ mean: 0.5, strength: 2 });
    expect(table).toHaveLength(101);
    // Six pairs: two agree on everything and four only on A and B.
    const a = Math.sqrt(3.5 / 8) / TYPICAL;
    const c = Math.sqrt(6.5 / 8) / TYPICAL;
    const alike = (1 + 2 * a + 2 * c) / (2 + 2 * a + 2 * c);
    const mixed = (1 + 2 * a) / (2 + 2 * a + 2 * c);
    expect(table[0]).toBeCloseTo(mixed, 3);
    expect(table[100]).toBeCloseTo(alike, 3);
    expect(table).toEqual([...table].sort((x, y) => x - y));
  });

  it('answers what the domain asks for', () => {
    const population = asPopulation(reference);
    expect(population.film('A')).toEqual({ score: 0.5, spread: reference.films.A?.[1] });
    expect(population.film('NOT THERE')).toBeNull();
    expect(population.baseAgreement).toBe(reference.summary.baseAgreement);
    expect(population.typicalSpread).toBe(reference.summary.typicalSpread);
    expect(population.taste).toBeNull();
    expect(population.compatibility).toBeNull();
    expect(population.referenceFilms).toEqual(reference.reference);
    expect(asPopulation({ ...reference, taste: PROTOTYPE_TASTE }).taste).toEqual(PROTOTYPE_TASTE);
  });
});

describe('a film in the population', () => {
  const allAbove = (count: number) => ({ count, sum: count, sumOfSquares: count });

  it('with few ratings stays near zero and near the typical spread; with many it follows them', () => {
    const few = filmInPopulation(allAbove(2), 5, 0.8);
    const many = filmInPopulation(allAbove(2000), 5, 0.8);
    expect(few.score).toBeCloseTo(2 / 7, 6);
    expect(many.score).toBeGreaterThan(0.99);
    expect(Math.abs(few.spread - 0.8)).toBeLessThan(0.2);
    expect(many.spread).toBeLessThan(0.1);
  });

  it('weighs between 0.5 and 2 by how much it splits people, and 1 when it is typical', () => {
    expect(divisiveness(0.8, 0.8)).toBe(1);
    expect(divisiveness(1.2, 0.8)).toBeCloseTo(1.5, 6);
    expect(divisiveness(0.1, 0.8)).toBe(0.5);
    expect(divisiveness(4, 0.8)).toBe(2);
  });
});

describe('the MovieLens files', () => {
  const CATALOG = [
    { id: 'Q1', imdbId: 'tt0114709' },
    { id: 'Q2', imdbId: 'tt12345678' },
    { id: 'Q3', imdbId: null },
  ];
  const LINKS = 'movieId,imdbId,tmdbId\n1,0114709,862\n2,0113497,8844\n300,12345678,\n';

  it('match their films to the catalog by IMDb id', () => {
    const films = filmsByMovieId(LINKS, CATALOG);
    expect([...films]).toEqual([
      ['1', 'Q1'],
      ['300', 'Q2'],
    ]);
  });

  async function* lines(text: string) {
    yield* text.split('\n');
  }
  const collect = async (text: string) => {
    const out: PersonRating[][] = [];
    for await (const ratings of peopleFrom(lines(text), filmsByMovieId(LINKS, CATALOG))) {
      out.push(ratings);
    }
    return out;
  };

  it('give the ratings one person at a time, without their id', async () => {
    const people = await collect(
      'userId,movieId,rating,timestamp\n1,1,4.0,964982703\n1,2,2.5,964981247\n2,300,5.0,964982224\n',
    );
    expect(people).toEqual([
      [
        { film: 'Q1', rating: 4 },
        { film: null, rating: 2.5 },
      ],
      [{ film: 'Q2', rating: 5 }],
    ]);
  });

  it('stop if a person comes back after another: the file is not ordered by person', async () => {
    await expect(
      collect('userId,movieId,rating,timestamp\n1,1,4.0,1\n2,1,3.0,1\n1,2,2.0,1\n'),
    ).rejects.toThrow(/ordered/);
  });

  it('stop at a line that is not a rating', async () => {
    await expect(collect('userId,movieId,rating,timestamp\n1,1,great,1\n')).rejects.toThrow(
      /line 2/,
    );
  });
});
