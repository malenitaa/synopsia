// Atlas Cines publishes every screening of its complexes in one file, which its robots.txt
// names for aggregators and apps (ADR-0023).
import {
  type ChainScreening,
  DAY,
  linkTo,
  nameOf,
  nextDay,
  TIME,
  titleAndYear,
  yearOf,
} from './screening.ts';

export const ATLAS_URL = 'https://www.atlascines.com/cines/horarios.json';
const ATLAS_HOST = ['www.atlascines.com'];

// Atlas files a screening before 06:00 under the night it belongs to; the page shows it on its
// calendar day, like every other source.
const NIGHT_ENDS = '06:00';

/**
 * Every screening in the file; null when it is not the Atlas file, or when it lists something and
 * none of it can be read: the format changed, which is not the same as having nothing on.
 */
export function atlasScreenings(source: unknown): ChainScreening[] | null {
  const complexes = (source as { complejos?: unknown } | null)?.complejos;
  if (!Array.isArray(complexes)) return null;
  const screenings: ChainScreening[] = [];
  let dropped = false;
  for (const complex of complexes) {
    const c = complex as { complejo?: unknown; funciones?: unknown } | null;
    const cinema = nameOf(c?.complejo);
    if (!cinema || !Array.isArray(c?.funciones)) {
      dropped = true;
      continue;
    }
    for (const row of c.funciones) {
      const r = (row ?? {}) as Record<string, unknown>;
      const film = titleAndYear(r.pelicula, yearOf(r.estreno));
      if (
        !film ||
        typeof r.fecha !== 'string' ||
        !DAY.test(r.fecha) ||
        typeof r.hora !== 'string' ||
        !TIME.test(r.hora)
      ) {
        dropped = true;
        continue;
      }
      const day = r.hora < NIGHT_ENDS ? nextDay(r.fecha) : r.fecha;
      screenings.push({
        cinema,
        day,
        time: r.hora,
        ...film,
        link: linkTo(ATLAS_HOST, r.pagina_pelicula),
      });
    }
  }
  return dropped && screenings.length === 0 ? null : screenings;
}
