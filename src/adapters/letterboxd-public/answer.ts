// The server side of reading one page of a public Letterboxd profile. It keeps nothing of what
// it reads; the only thing it counts is how many pages each caller has asked for.
import type { Result } from '#domain/history.ts';
import type { ParsedFilmsPage } from './parse-films.ts';
import { readPageRequest } from './protocol.ts';

export type FilmsPageAnswer =
  | { status: 200; body: ParsedFilmsPage }
  | { status: 400 | 404 | 429 | 502; body: { error: string } };

type FetchPage = (
  user: string,
  page: number,
) => Promise<Result<ParsedFilmsPage, 'not-found' | 'unreachable'>>;

/** `take` says whether this caller may still read a page; it is asked only for a valid request. */
export async function answerFilmsPage(
  body: unknown,
  take: () => boolean,
  fetchPage: FetchPage,
): Promise<FilmsPageAnswer> {
  const request = readPageRequest(body);
  if (!request) return { status: 400, body: { error: 'invalid-request' } };
  if (!take()) return { status: 429, body: { error: 'too-many-requests' } };
  const result = await fetchPage(request.username, request.page);
  if (result.ok) return { status: 200, body: result.value };
  return { status: result.error === 'not-found' ? 404 : 502, body: { error: result.error } };
}
