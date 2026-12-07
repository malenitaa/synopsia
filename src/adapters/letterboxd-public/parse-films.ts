// Reads the HTML of a Letterboxd /films page. The page is data from outside, never
// instructions: only the film name, year, star rating and like are taken from it, by their
// markup.

export interface ParsedFilm {
  title: string;
  /** Null when the name has no "(YYYY)" at the end. */
  year: number | null;
  /** On the Letterboxd 0.5-to-5 scale, or null when the film is not rated. */
  rating: number | null;
  /** The heart the person gave the film, next to its rating. */
  liked: boolean;
}

export interface ParsedFilmsPage {
  films: ParsedFilm[];
  /** The last page number of the pager, or 1 when there is no pager. */
  lastPage: number;
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"' };

// One pass, so an escaped entity such as "&#38;lt;" stays the text "&lt;" instead of being
// decoded twice. A code point past Unicode is left as it came rather than throwing.
function decode(text: string): string {
  return text.replace(/&(#\d+|#x[0-9a-f]+|amp|lt|gt|quot);/gi, (whole, body: string) => {
    if (body[0] !== '#') return NAMED[body.toLowerCase()] ?? whole;
    const hex = body[1] === 'x' || body[1] === 'X';
    const code = Number.parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
    return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

function titleAndYear(name: string): { title: string; year: number | null } {
  const match = /^(.*) \((\d{4})\)$/.exec(name);
  if (!match) return { title: name, year: null };
  // A year before 1000 is not a film's year: the name keeps it as text.
  const year = Number(match[2]);
  return year >= 1000 ? { title: match[1] as string, year } : { title: name, year: null };
}

const NAME = /data-item-name="([^"]*)"/g;
const RATED = /\brated-(\d+)\b/;
const LIKED = /\bicon-liked\b/;
const PAGE = /\/films\/page\/(\d+)\//g;

export function parseFilmsPage(html: string): ParsedFilmsPage {
  const films: ParsedFilm[] = [];
  // Each film is a name, then its rating span before the next name. A window from one name to
  // the next holds that film and nothing of the next one.
  const names = [...html.matchAll(NAME)];
  names.forEach((match, i) => {
    const from = (match.index ?? 0) + match[0].length;
    const next = i + 1 < names.length ? (names[i + 1]?.index ?? html.length) : html.length;
    // The film's own list item ends its window too, so a rating further down the page, in
    // another section, is not taken for the last film's.
    const end = html.indexOf('</li>', from);
    const to = end === -1 ? next : Math.min(next, end);
    const own = html.slice(from, to);
    const rated = RATED.exec(own);
    const half = rated ? Number(rated[1]) : 0;
    // A class outside rated-1 to rated-10 is not a rating: the film keeps no rating rather
    // than the whole page being refused for it.
    const stars = half >= 1 && half <= 10 ? half / 2 : null;
    films.push({
      ...titleAndYear(decode(match[1] as string)),
      rating: stars,
      liked: LIKED.test(own),
    });
  });

  let lastPage = 1;
  for (const match of html.matchAll(PAGE)) lastPage = Math.max(lastPage, Number(match[1]));
  return { films, lastPage };
}
