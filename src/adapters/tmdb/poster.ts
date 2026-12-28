// Posters, synopses and photos of people from TMDB, only to show them: the model never sees
// TMDB data. The key stays on the server, and every image is passed on by our server so that
// the person's browser never asks TMDB for anything.
import type { Result } from '#domain/history.ts';
import { fetchWithin } from '../follow.ts';

const API = 'https://api.themoviedb.org/3/movie/';
const PEOPLE = 'https://api.themoviedb.org/3/person/';
// Wide enough for a card on a phone with a dense screen, small enough to pass on quickly.
const IMAGES = 'https://image.tmdb.org/t/p/w342';
// Tall enough for the big card of a director on a dense screen; the same file serves the small
// round ones and is cached.
const FACES = 'https://image.tmdb.org/t/p/h632';
const API_HOST = ['api.themoviedb.org'];
const IMAGE_HOST = ['image.tmdb.org'];
const TMDB_ID = /^\d+$/;
const POSTER_PATH = /^\/[\w-]+\.(jpg|jpeg|png|webp)$/;
// Long enough for any synopsis TMDB writes; anything longer is not what we asked for.
const MAX_SYNOPSIS = 2000;

export type Poster = { bytes: Uint8Array<ArrayBuffer>; type: string };
export type PosterError = { kind: 'no-poster' };

const none = { ok: false, error: { kind: 'no-poster' } } as const;

type Details = { path: string | null; synopsis: string | null };
const nothing: Details = { path: null, synopsis: null };

// A TMDB that does not answer must not hold an endpoint open until the host cuts it.
const TIMEOUT = 8_000;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
// A w342 poster or a face is tens of kilobytes; anything near this is not one.
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** The body, or null as soon as it passes `max` bytes: not every answer says its size. */
async function bytesUpTo(response: Response, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
  const reader = response.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

/** Without a key there are no posters nor synopses, and nothing is asked of TMDB. */
export function tmdbPosters(token: string | undefined, send: typeof fetch = fetch) {
  // What TMDB answered for each film: where its poster is and its synopsis. Kept while the
  // server runs: a film keeps both, and the image itself is cached by whoever asks for it.
  const details = new Map<string, Details>();

  async function detailsOf(tmdbId: string): Promise<Details> {
    const known = details.get(tmdbId);
    if (known) return known;
    const response = await fetchWithin(
      API_HOST,
      API + tmdbId,
      {
        headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT),
      },
      send,
    );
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

  // Where the photo of each person is, as TMDB answered it. Kept while the server runs.
  const faces = new Map<string, string | null>();

  async function faceOf(tmdbPersonId: string): Promise<string | null> {
    if (faces.has(tmdbPersonId)) return faces.get(tmdbPersonId) ?? null;
    const response = await fetchWithin(
      API_HOST,
      PEOPLE + tmdbPersonId,
      {
        headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT),
      },
      send,
    );
    if (!response.ok) return null;
    const body: unknown = await response.json();
    const found =
      typeof body === 'object' && body !== null && 'profile_path' in body
        ? body.profile_path
        : null;
    const path = typeof found === 'string' && POSTER_PATH.test(found) ? found : null;
    faces.set(tmdbPersonId, path);
    return path;
  }

  async function imageAt(url: string): Promise<Result<Poster, PosterError>> {
    const response = await fetchWithin(
      IMAGE_HOST,
      url,
      { signal: AbortSignal.timeout(TIMEOUT) },
      send,
    );
    const type = (response.headers.get('content-type') ?? '').split(';')[0]?.trim() ?? '';
    // Only raster images are passed on: an SVG served from our origin could carry script.
    if (!response.ok || !IMAGE_TYPES.has(type)) return none;
    if (Number(response.headers.get('content-length') ?? 0) > MAX_IMAGE_BYTES) return none;
    const bytes = await bytesUpTo(response, MAX_IMAGE_BYTES);
    return bytes ? { ok: true, value: { bytes, type } } : none;
  }

  return {
    async image(tmdbId: string): Promise<Result<Poster, PosterError>> {
      if (!token || !TMDB_ID.test(tmdbId)) return none;
      try {
        const { path } = await detailsOf(tmdbId);
        return path ? await imageAt(IMAGES + path) : none;
      } catch {
        return none;
      }
    },

    /** The photo of a person, by their TMDB person id. */
    async photo(tmdbPersonId: string): Promise<Result<Poster, PosterError>> {
      if (!token || !TMDB_ID.test(tmdbPersonId)) return none;
      try {
        const path = await faceOf(tmdbPersonId);
        return path ? await imageAt(FACES + path) : none;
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
