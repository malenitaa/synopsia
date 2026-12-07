// Builds a history from someone's public Letterboxd /films pages (ADR-0018). The pages are
// read one at a time, so no single request has to pull a whole profile; each page is fetched
// on its own, which stays within a host's time limit and is gentle on Letterboxd.
import type { History, Result, Scale } from '#domain/history.ts';
import type { ParsedFilmsPage } from './parse-films.ts';

// Letterboxd rates in half stars, the same scale a Letterboxd export uses.
const LETTERBOXD: Scale = { min: 0.5, max: 5, step: 0.5 };

export type LetterboxdError = {
  kind: 'invalid-username' | 'no-such-profile' | 'profile-unreadable' | 'no-films';
};

/** A Letterboxd username: lowercase letters, digits and underscores, up to 30. */
export const USERNAME = /^[a-z0-9_]{1,30}$/i;
// How many pages one read may pull, so a huge profile cannot go on forever. 20 pages of 72 is
// about 1,400 films.
export const MAX_PAGES = 20;

/** Gets one parsed /films page of a user, or says it is missing or cannot be reached. */
export type GetPage = (
  user: string,
  page: number,
) => Promise<Result<ParsedFilmsPage, 'not-found' | 'unreachable'>>;

/** Reads a whole profile, a page at a time, into a history. `getPage` does one page. */
export async function readLetterboxdProfile(
  username: string,
  getPage: GetPage,
  maxPages: number = MAX_PAGES,
): Promise<Result<History, LetterboxdError>> {
  if (!USERNAME.test(username)) return { ok: false, error: { kind: 'invalid-username' } };

  const first = await getPage(username, 1);
  if (!first.ok) {
    return {
      ok: false,
      error: { kind: first.error === 'not-found' ? 'no-such-profile' : 'profile-unreadable' },
    };
  }
  if (first.value.films.length === 0) return { ok: false, error: { kind: 'no-films' } };

  const films = [...first.value.films];
  const lastPage = Math.min(first.value.lastPage, maxPages);
  for (let page = 2; page <= lastPage; page++) {
    const next = await getPage(username, page);
    if (!next.ok) return { ok: false, error: { kind: 'profile-unreadable' } };
    films.push(...next.value.films);
  }
  // A profile can shift while it is read, so a film may come on two pages: it counts once.
  const seen = new Set<string>();
  const once = films.filter((film) => {
    const key = `${film.title}\u0000${film.year}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return {
    ok: true,
    value: {
      source: 'letterboxd',
      scale: LETTERBOXD,
      watched: once.map((film) => ({ ...film, liked: false, rewatches: 0 })),
      watchlist: [],
    },
  };
}
