import { describe, expect, it } from 'vitest';
import type { PersonRating } from '#adapters/movielens/population.ts';
import { similarFilmsBuilder } from '#adapters/movielens/similar-films.ts';

const POPULAR = ['A1', 'A2', 'A3', 'B1', 'B2'];
const OPTIONS = { neighbors: 2, minRaters: 2, shrinkage: 0 };

// Half the people love the A films and dislike the B films; the other half the other way.
// Everyone also rated a film outside the popular list, which only sets their scale.
const person = (lovesA: boolean): PersonRating[] => [
  { film: 'A1', rating: lovesA ? 5 : 1 },
  { film: 'A2', rating: lovesA ? 5 : 1 },
  { film: 'A3', rating: lovesA ? 4 : 2 },
  { film: 'B1', rating: lovesA ? 1 : 5 },
  { film: 'B2', rating: lovesA ? 2 : 4 },
  { film: 'NOT-POPULAR', rating: 3 },
  { film: null, rating: 3 },
];

function build(people: PersonRating[][], options = OPTIONS) {
  const builder = similarFilmsBuilder(POPULAR, options);
  for (const ratings of people) builder.addPerson(ratings);
  return builder.build();
}

describe('films similar by how people rate them', () => {
  const table = build([person(true), person(true), person(false), person(false)]);

  it('pairs each popular film with the ones people rate the same way, most similar first', () => {
    expect(table.films.A1?.map(([id]) => id)).toEqual(['A2', 'A3']);
    // The A films go against B1: they are not similar, however few films are left.
    expect(table.films.B1?.map(([id]) => id)).toEqual(['B2']);
  });

  it('says how many people rated both and what share of them landed on the same side', () => {
    const [, similarity, raters, agreed] = table.films.A1?.[0] ?? [];
    expect(raters).toBe(4);
    expect(agreed).toBe(1);
    expect(similarity).toBeCloseTo(1, 3);
    const [, , , agreedOnA3] = table.films.A1?.[1] ?? [];
    expect(agreedOnA3).toBe(1);
  });

  it('leaves out pairs rated by too few people, and shrinks the ones rated by few', () => {
    const one = build([person(true)]);
    expect(one.films.A1).toEqual([]);
    const shrunk = build([person(true), person(true), person(false), person(false)], {
      ...OPTIONS,
      shrinkage: 4,
    });
    // Four raters and a shrinkage worth four: half of the similarity.
    expect(shrunk.films.A1?.[0]?.[1]).toBeCloseTo((table.films.A1?.[0]?.[1] ?? 0) / 2, 3);
  });

  it('carries only aggregates, and gives the same table twice', () => {
    expect(Object.keys(table.films).sort()).toEqual([...POPULAR].sort());
    expect(JSON.stringify(build([person(true), person(false), person(true)]))).toBe(
      JSON.stringify(build([person(true), person(false), person(true)])),
    );
  });
});
