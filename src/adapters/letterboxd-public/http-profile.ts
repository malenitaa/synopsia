// Fetches one public /films page of a Letterboxd profile, server side, and parses it. It says
// who it is and why, and does nothing to get around a block: if Letterboxd refuses, the read
// fails and the person is told, rather than the request being disguised or retried behind a
// proxy.
import type { Result } from '#domain/history.ts';
import { textUpTo } from '../sitedigo/read.ts';
import { type ParsedFilmsPage, parseFilmsPage } from './parse-films.ts';

export const USER_AGENT =
  'synopsia (+https://synopsia.vercel.app): reads a public Letterboxd film list when a person asks to compare with it';

/** A page lists 72 films, well under a megabyte; one many times that is not a profile. */
export const MAX_PAGE_BYTES = 5 * 1024 * 1024;

/** Fetches and parses page `n` of `user`'s films, or says it is missing or cannot be reached. */
export async function fetchFilmsPage(
  user: string,
  n: number,
  send: typeof fetch = fetch,
): Promise<Result<ParsedFilmsPage, 'not-found' | 'unreachable'>> {
  const path = n === 1 ? `${user}/films/` : `${user}/films/page/${n}/`;
  try {
    const response = await send(`https://letterboxd.com/${path}`, {
      headers: { 'user-agent': USER_AGENT, accept: 'text/html' },
      signal: AbortSignal.timeout(20_000),
    });
    if (response.status === 404) return { ok: false, error: 'not-found' };
    if (!response.ok) return { ok: false, error: 'unreachable' };
    // A redirect may move within Letterboxd; an answer from any other host is not a profile.
    if (response.redirected && new URL(response.url).hostname !== 'letterboxd.com') {
      return { ok: false, error: 'unreachable' };
    }
    const html = await textUpTo(response, MAX_PAGE_BYTES);
    if (html === null) return { ok: false, error: 'unreachable' };
    return { ok: true, value: parseFilmsPage(html) };
  } catch {
    return { ok: false, error: 'unreachable' };
  }
}
