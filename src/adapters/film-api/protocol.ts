// What travels between the browser and the server to show one film: the browser sends the
// catalog id of the film and nothing else. The answer is data from outside and is checked
// field by field.

export const filmCardPath = (id: string) => `/api/films/${encodeURIComponent(id)}`;
export const posterPath = (id: string) => `/api/films/${encodeURIComponent(id)}/poster`;

/** A film as it is shown on its own: its title, its year and who directed it, by name. */
export interface FilmCard {
  id: string;
  title: string;
  year: number | null;
  directors: string[];
}

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

/** The card, or null if the answer is not what it should be. */
export function readFilmCard(body: unknown): FilmCard | null {
  if (!isObject(body) || typeof body.id !== 'string' || typeof body.title !== 'string') {
    return null;
  }
  if (body.year !== null && !Number.isInteger(body.year)) return null;
  const directors = body.directors;
  if (!Array.isArray(directors) || !directors.every((d) => typeof d === 'string')) return null;
  return { id: body.id, title: body.title, year: body.year as number | null, directors };
}
