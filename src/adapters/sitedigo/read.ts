// Reads the Buenos Aires showtimes Sitedigo publishes, server side. Sitedigo gathers the
// listings of the city's cinemas and serves them as one public file, the one its own page
// reads. The read says who it is and why, and does nothing to get around a block: if Sitedigo
// refuses, the read fails and the page says so, rather than the request being disguised or
// retried.

import { fetchWithin } from '../follow.ts';

export const SITEDIGO_URL = 'https://sitedigo.com/data/cartelera.json';

export const USER_AGENT =
  'synopsia (+https://synopsia.vercel.app): reads the public Buenos Aires showtimes to show them on its showtimes page';

/** The file is about 2 MB for a month of showtimes; one many times that is not it. */
export const MAX_BYTES = 16 * 1024 * 1024;

/**
 * The parsed file, or null when it could not be read, whatever the reason. Our own showtimes
 * file is read the same way, from where the scheduled job publishes it. A redirect is followed
 * only to `hosts`.
 */
export async function fetchSitedigo(
  send: typeof fetch = fetch,
  url: string = SITEDIGO_URL,
  hosts: readonly string[] = ['sitedigo.com'],
): Promise<unknown | null> {
  try {
    const response = await fetchWithin(
      hosts,
      url,
      {
        headers: { 'user-agent': USER_AGENT, accept: 'application/json' },
        signal: AbortSignal.timeout(15_000),
      },
      send,
    );
    if (!response.ok) return null;
    const text = await textUpTo(response, MAX_BYTES);
    return text === null ? null : (JSON.parse(text) as unknown);
  } catch {
    return null;
  }
}

/** The body as text, or null as soon as it passes `max` bytes. */
export async function textUpTo(response: Response, max: number): Promise<string | null> {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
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
  return new Blob(chunks as BlobPart[]).text();
}
