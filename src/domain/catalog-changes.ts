// What a rebuild of the catalog takes away: the films people could find and no longer can.
import type { CatalogFilm } from './catalog.ts';
import { buildIndex, type CatalogIndex, candidatesFor } from './film-recognition.ts';

export interface LostFilm {
  before: CatalogFilm;
  /** The same film in the new catalog; null when it left. */
  after: CatalogFilm | null;
  reason: 'left' | 'title' | 'year' | 'ambiguous';
}

const finds = (index: CatalogIndex, film: CatalogFilm) => {
  const found = candidatesFor(index, { title: film.title, year: film.year });
  return found.length === 1 && found[0]?.id === film.id;
};

/** The films their own title and year found in the old catalog and do not find in the new one. */
export function lostFilms(
  before: readonly CatalogFilm[],
  after: readonly CatalogFilm[],
): LostFilm[] {
  const old = buildIndex(before);
  const current = buildIndex(after);
  const lost: LostFilm[] = [];
  for (const film of before) {
    if (!finds(old, film) || finds(current, film)) continue;
    const now = current.byId.get(film.id) ?? null;
    lost.push({ before: film, after: now, reason: reasonFor(film, now, current) });
  }
  return lost;
}

function reasonFor(
  film: CatalogFilm,
  now: CatalogFilm | null,
  current: CatalogIndex,
): LostFilm['reason'] {
  if (now === null) return 'left';
  const found = candidatesFor(current, { title: film.title, year: film.year });
  if (found.some((f) => f.id === film.id)) return 'ambiguous';
  return now.year === film.year ? 'title' : 'year';
}
