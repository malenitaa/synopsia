// Films similar by how the people of MovieLens rate them. Only aggregates leave this file: for
// each popular film, its most similar films, how many people rated both and what share of
// them agreed. No person and no single rating.
import { ownScale } from '#domain/own-scale.ts';
import type { PersonRating } from './population.ts';

export interface SimilarOptions {
  /** How many similar films each film keeps. */
  neighbors: number;
  /** A pair needs this many people who rated both. */
  minRaters: number;
  /** How many raters a similarity is worth when it starts at zero: few raters, less similar. */
  shrinkage: number;
}

export const SIMILAR_DEFAULTS: SimilarOptions = { neighbors: 20, minRaters: 20, shrinkage: 50 };

/** Each similar film is `[id, similarity, raters, share that agreed]`. */
export type SimilarEntry = [id: string, similarity: number, raters: number, agreed: number];

export interface SimilarFilms {
  films: Record<string, SimilarEntry[]>;
}

const round = (value: number, decimals: number) => {
  const unit = 10 ** decimals;
  return Math.round(value * unit) / unit;
};

/**
 * Takes the ratings of one person at a time. Each rating is read on the person's own scale,
 * from all their ratings, and the similarity of two films is the cosine of those values over
 * everyone, a missing rating counting as the person's mean. Only the upper half of the table
 * of pairs is kept: `popular.length` squared over two numbers per sum.
 */
export function similarFilmsBuilder(
  popular: readonly string[],
  options: SimilarOptions = SIMILAR_DEFAULTS,
) {
  const n = popular.length;
  const indexOf = new Map(popular.map((id, i) => [id, i]));
  const cells = (n * (n - 1)) / 2;
  const products = new Float64Array(cells);
  const raters = new Uint32Array(cells);
  const agreed = new Uint32Array(cells);
  const squares = new Float64Array(n);
  // Where row i of the upper half starts, so the cell of (i, j) with i < j is start[i] + j.
  const start = Float64Array.from({ length: n }, (_, i) => i * n - (i * (i + 1)) / 2 - i - 1);

  function addPerson(ratings: readonly PersonRating[]): void {
    const own = ownScale(ratings.map((r) => r.rating));
    const rated: [index: number, value: number][] = [];
    for (const { film, rating } of ratings) {
      const i = film === null ? undefined : indexOf.get(film);
      if (i !== undefined) rated.push([i, own(rating)]);
    }
    rated.sort(([a], [b]) => a - b);
    for (let a = 0; a < rated.length; a++) {
      const [i, x] = rated[a] as [number, number];
      squares[i] = (squares[i] as number) + x * x;
      for (let b = a + 1; b < rated.length; b++) {
        const [j, y] = rated[b] as [number, number];
        const cell = (start[i] as number) + j;
        products[cell] = (products[cell] as number) + x * y;
        raters[cell] = (raters[cell] as number) + 1;
        if (x * y > 0) agreed[cell] = (agreed[cell] as number) + 1;
      }
    }
  }

  function build(): SimilarFilms {
    const found: SimilarEntry[][] = popular.map(() => []);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const cell = (start[i] as number) + j;
        const count = raters[cell] as number;
        if (count < options.minRaters) continue;
        const norm = Math.sqrt((squares[i] as number) * (squares[j] as number));
        if (norm === 0) continue;
        const cosine = (products[cell] as number) / norm;
        const similarity = (cosine * count) / (count + options.shrinkage);
        // A film that goes against another is not similar to it.
        if (similarity <= 0) continue;
        const share = round((agreed[cell] as number) / count, 3);
        const value = round(similarity, 4);
        (found[i] as SimilarEntry[]).push([popular[j] as string, value, count, share]);
        (found[j] as SimilarEntry[]).push([popular[i] as string, value, count, share]);
      }
    }
    const films: Record<string, SimilarEntry[]> = {};
    popular.forEach((id, i) => {
      films[id] = (found[i] as SimilarEntry[])
        .sort(([a, x], [b, y]) => y - x || (a < b ? -1 : a > b ? 1 : 0))
        .slice(0, options.neighbors);
    });
    return { films };
  }

  return { addPerson, build };
}
