// One page of a Letterboxd profile as the browser gets it: a request to synopsia's own
// endpoint, which reads Letterboxd server side. Only the username and the page number go.
import type { Result } from '#domain/history.ts';
import type { ParsedFilmsPage } from './parse-films.ts';
import { filmsPagePath, readPageResponse } from './protocol.ts';
import type { GetPage } from './read-profile.ts';

export function httpLetterboxdPages(send: typeof fetch = fetch): GetPage {
  return async (user, page): Promise<Result<ParsedFilmsPage, 'not-found' | 'unreachable'>> => {
    try {
      const response = await send(filmsPagePath(user, page));
      if (response.status === 404) return { ok: false, error: 'not-found' };
      const parsed = response.ok ? readPageResponse(await response.json()) : null;
      return parsed ? { ok: true, value: parsed } : { ok: false, error: 'unreachable' };
    } catch {
      return { ok: false, error: 'unreachable' };
    }
  };
}
