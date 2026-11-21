// Posters from TMDB, the only thing synopsia takes from it: the model never sees TMDB data.
// The key stays on the server, and the image is passed on by our server so that the person's
// browser never asks TMDB for anything.
import type { Result } from '#domain/history.ts';

const API = 'https://api.themoviedb.org/3/movie/';
// Wide enough for a card on a phone with a dense screen, small enough to pass on quickly.
const IMAGES = 'https://image.tmdb.org/t/p/w342';
const TMDB_ID = /^\d+$/;
const POSTER_PATH = /^\/[\w-]+\.(jpg|jpeg|png|webp)$/;

export type Poster = { bytes: Uint8Array<ArrayBuffer>; type: string };
export type PosterError = { kind: 'no-poster' };

const none = { ok: false, error: { kind: 'no-poster' } } as const;

/** Without a key there are no posters, and nothing is asked of TMDB. */
export function tmdbPosters(token: string | undefined, send: typeof fetch = fetch) {
  // Where the poster of each film is, as TMDB answered it. Kept while the server runs: a film
  // keeps its poster, and the image itself is cached by whoever asks for it.
  const paths = new Map<string, string | null>();

  async function pathOf(tmdbId: string): Promise<string | null> {
    if (paths.has(tmdbId)) return paths.get(tmdbId) ?? null;
    const response = await send(API + tmdbId, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
    });
    if (!response.ok) return null;
    const body: unknown = await response.json();
    const found =
      typeof body === 'object' && body !== null && 'poster_path' in body ? body.poster_path : null;
    const path = typeof found === 'string' && POSTER_PATH.test(found) ? found : null;
    paths.set(tmdbId, path);
    return path;
  }

  return {
    async image(tmdbId: string): Promise<Result<Poster, PosterError>> {
      if (!token || !TMDB_ID.test(tmdbId)) return none;
      try {
        const path = await pathOf(tmdbId);
        if (!path) return none;
        const response = await send(IMAGES + path);
        const type = response.headers.get('content-type') ?? '';
        if (!response.ok || !type.startsWith('image/')) return none;
        return { ok: true, value: { bytes: new Uint8Array(await response.arrayBuffer()), type } };
      } catch {
        return none;
      }
    },
  };
}
