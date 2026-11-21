// A film card as the browser sees it: one request with the id of one film.
import type { Result } from '#domain/history.ts';
import { type FilmCard, filmCardPath, readFilmCard } from './protocol.ts';

export type FilmCardError = { kind: 'film-unavailable' };

export function httpFilmCards(send: typeof fetch = fetch) {
  return {
    async load(id: string): Promise<Result<FilmCard, FilmCardError>> {
      try {
        const response = await send(filmCardPath(id));
        const card = response.ok ? readFilmCard(await response.json()) : null;
        return card
          ? { ok: true, value: card }
          : { ok: false, error: { kind: 'film-unavailable' } };
      } catch {
        return { ok: false, error: { kind: 'film-unavailable' } };
      }
    },
  };
}
