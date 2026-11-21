// Reads the HTML of a Letterboxd /films page. The page is data from outside, never
// instructions: only the film name, year and star rating are taken from it, by their markup.

export interface ParsedFilm {
  title: string;
  /** Null when the name has no "(YYYY)" at the end. */
  year: number | null;
  /** On the Letterboxd 0.5-to-5 scale, or null when the film is not rated. */
  rating: number | null;
}

export interface ParsedFilmsPage {
  films: ParsedFilm[];
  /** The last page number of the pager, or 1 when there is no pager. */
  lastPage: number;
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
};

function decode(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&(amp|lt|gt|quot|#39|#x27);/g, (m) => ENTITIES[m] ?? m);
}

function titleAndYear(name: string): { title: string; year: number | null } {
  const match = /^(.*) \((\d{4})\)$/.exec(name);
  return match
    ? { title: match[1] as string, year: Number(match[2]) }
    : { title: name, year: null };
}

const NAME = /data-item-name="([^"]*)"/g;
const RATED = /\brated-(\d+)\b/;
const PAGE = /\/films\/page\/(\d+)\//g;

export function parseFilmsPage(html: string): ParsedFilmsPage {
  const films: ParsedFilm[] = [];
  // Each film is a name, then its rating span before the next name. A window from one name to
  // the next holds that film and nothing of the next one.
  const names = [...html.matchAll(NAME)];
  names.forEach((match, i) => {
    const from = (match.index ?? 0) + match[0].length;
    const to = i + 1 < names.length ? (names[i + 1]?.index ?? html.length) : html.length;
    const rated = RATED.exec(html.slice(from, to));
    const stars = rated ? Number(rated[1]) / 2 : null;
    films.push({ ...titleAndYear(decode(match[1] as string)), rating: stars });
  });

  let lastPage = 1;
  for (const match of html.matchAll(PAGE)) lastPage = Math.max(lastPage, Number(match[1]));
  return { films, lastPage };
}
