// How films do among the people of the reference population, each rating read on the scale of
// the person who gave it.

/** A film in the population: how it does in general and how much it splits people. */
export interface PopulationFilm {
  /** Deviations above or below the mean of the people who rated it. Zero is an average film. */
  score: number;
  /** How far apart its ratings are from one another. */
  spread: number;
}

/** The ratings of one film, on the raters' own scales, added up. */
export interface FilmRatings {
  count: number;
  sum: number;
  sumOfSquares: number;
}

/** Pulled toward zero: a film with few ratings is not far from average yet. */
function score(ratings: FilmRatings, shrinkage: number): number {
  return ratings.sum / (ratings.count + shrinkage);
}

function squaresAround(ratings: FilmRatings, center: number): number {
  return ratings.sumOfSquares - 2 * center * ratings.sum + ratings.count * center ** 2;
}

/** The spread of a film's ratings around its score, over all films and all their ratings. */
export function typicalSpread(films: Iterable<FilmRatings>, shrinkage: number): number {
  let squares = 0;
  let count = 0;
  for (const film of films) {
    squares += squaresAround(film, score(film, shrinkage));
    count += film.count;
  }
  return count === 0 ? 0 : Math.sqrt(squares / count);
}

/**
 * The score and the spread of a film. `shrinkage` is how many ratings the starting point is
 * worth: an average score and the typical spread. With few ratings the film stays near it.
 */
export function filmInPopulation(
  ratings: FilmRatings,
  shrinkage: number,
  typical: number,
): PopulationFilm {
  const center = score(ratings, shrinkage);
  const squares = squaresAround(ratings, center) + shrinkage * typical ** 2;
  return { score: center, spread: Math.sqrt(squares / (ratings.count + shrinkage)) };
}

/**
 * How much a film counts when two people are compared. A film that splits people says more
 * about a pair than one nearly everyone likes, but that one still counts at least half.
 */
export function divisiveness(spread: number, typical: number): number {
  return Math.min(2, Math.max(0.5, spread / typical));
}
