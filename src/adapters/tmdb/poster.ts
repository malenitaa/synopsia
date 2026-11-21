// Posters and synopses from TMDB, only to show them: the model never sees TMDB data. The key
// stays on the server, and the image is passed on by our server so that the person's browser
// never asks TMDB for anything.
import type { Result } from '#domain/history.ts';

const API = 'https://api.themoviedb.org/3/movie/';
// Wide enough for a card on a phone with a dense screen, small enough to pass on quickly.
const IMAGES = 'https://image.tmdb.org/t/p/w342';
const TMDB_ID = /^\d+$/;
const POSTER_PATH = /^\/[\w-]+\.(jpg|jpeg|png|webp)$/;
// Long enough for any synopsis TMDB writes; anything longer is not what we asked for.
const MAX_SYNOPSIS = 2000;

export type Poster = { bytes: Uint8Array<ArrayBuffer>; type: string };
export type PosterError = { kind: 'no-poster' };

const none = { ok: false, error: { kind: 'no-poster' } } as const;

type Details = { path: string | null; synopsis: string | null };
const nothing: Details = { path: null, synopsis: null };

/** Without a key there are no posters nor synopses, and nothing is asked of TMDB. */
export function tmdbPosters(token: string | undefined, send: typeof fetch = fetch) {
  // What TMDB answered for each film: where its poster is and its synopsis. Kept while the
  // server runs: a film keeps both, and the image itself is cached by whoever asks for it.
  const details = new Map<string, Details>();

  async function detailsOf(tmdbId: string): Promise<Details> {
    const known = details.get(tmdbId);
    if (known) return known;
    const response = await send(API + tmdbId, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
    });
    if (!response.ok) return nothing;
    const body: unknown = await response.json();
    const field = (name: string): unknown =>
      typeof body === 'object' && body !== null && name in body
        ? (body as Record<string, unknown>)[name]
        : null;
    const poster = field('poster_path');
    const overview = field('overview');
    const found: Details = {
      path: typeof poster === 'string' && POSTER_PATH.test(poster) ? poster : null,
      synopsis:
        typeof overview === 'string' && overview.trim() !== '' && overview.length <= MAX_SYNOPSIS
          ? overview.trim()
          : null,
    };
    details.set(tmdbId, found);
    return found;
  }

  return {
    async image(tmdbId: string): Promise<Result<Poster, PosterError>> {
      if (!token || !TMDB_ID.test(tmdbId)) return none;
      try {
        const { path } = await detailsOf(tmdbId);
        if (!path) return none;
        const response = await send(IMAGES + path);
        const type = response.headers.get('content-type') ?? '';
        if (!response.ok || !type.startsWith('image/')) return none;
        return { ok: true, value: { bytes: new Uint8Array(await response.arrayBuffer()), type } };
      } catch {
        return none;
      }
    },

    /** The synopsis TMDB writes for a film, or null when there is none or it cannot be had. */
    async synopsis(tmdbId: string): Promise<string | null> {
      if (!token || !TMDB_ID.test(tmdbId)) return null;
      try {
        return (await detailsOf(tmdbId)).synopsis;
      } catch {
        return null;
      }
    },
  };
}
