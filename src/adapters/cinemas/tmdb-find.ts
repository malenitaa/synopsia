// Which film a Spanish title is, asked to TMDB when the catalog does not find it (ADR-0023).
// TMDB has the titles films open with in Argentina, which Wikidata often lacks. Only its id is
// kept, to find the film in the catalog; nothing TMDB says about the film reaches the model.

const SEARCH = 'https://api.themoviedb.org/3/search/movie';

/**
 * The TMDB id of the first result released within a year of `year`. Without a year it does
 * not guess: a bare title such as "La casa" is many films.
 */
export async function tmdbIdFor(
  title: string,
  year: number | null,
  token: string,
  send: typeof fetch = fetch,
): Promise<string | null> {
  if (year === null) return null;
  const query = new URLSearchParams({
    query: title,
    language: 'es-AR',
    region: 'AR',
    include_adult: 'false',
  });
  try {
    const response = await send(`${SEARCH}?${query}`, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    const results = ((await response.json()) as { results?: unknown }).results;
    if (!Array.isArray(results)) return null;
    for (const r of results) {
      const { id, release_date } = (r ?? {}) as { id?: unknown; release_date?: unknown };
      const released = typeof release_date === 'string' ? Number(release_date.slice(0, 4)) : 0;
      if (!Number.isInteger(id)) continue;
      if (released > 0 && Math.abs(released - year) <= 1) return String(id);
    }
    return null;
  } catch {
    return null;
  }
}
