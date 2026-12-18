// Reads the Buenos Aires cinema chains and writes our own showtimes file (ADR-0023) to
// data/showtimes/showtimes.json, which git ignores. The scheduled workflow runs it a few times a
// day and publishes the file; visitors never trigger a read of a cinema. Run it with
// `npm run showtimes`. With TMDB_TOKEN set, a Spanish title the catalog does not know is looked
// up in TMDB to find which catalog film it is. With CINEMA_API_URL set, the showtimes come from
// cinema-api, at that address, instead of from each chain.
//
// Every request says who it is, waits a second after the one before, and is not retried: a
// chain that refuses or fails is left out of this run and named as missing.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ATLAS_URL, atlasScreenings } from '#adapters/cinemas/atlas.ts';
import { readCinemaApi } from '#adapters/cinemas/cinema-api.ts';
import {
  CINEMARK_API,
  CINEMARK_HEADERS,
  cinemarkMovies,
  cinemarkScreenings,
  cinemarkTheaters,
} from '#adapters/cinemas/cinemark.ts';
import { type ChainRead, ownFileFrom } from '#adapters/cinemas/own-file.ts';
import { readJson } from '#adapters/cinemas/read.ts';
import type { ChainScreening } from '#adapters/cinemas/screening.ts';
import { tmdbIdFor } from '#adapters/cinemas/tmdb-find.ts';
import { readJsonFile } from '#adapters/json-file.ts';
import { DAYS, dayInBuenosAires, daysAfter } from '#adapters/sitedigo/billboard.ts';
import type { CatalogFilm } from '#domain/catalog.ts';

const OUT = 'data/showtimes';
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let last = 0;
async function politely<T>(read: () => Promise<T>): Promise<T> {
  await sleep(Math.max(0, last + 1000 - Date.now()));
  try {
    return await read();
  } finally {
    last = Date.now();
  }
}

async function atlas(): Promise<ChainRead> {
  const source = await politely(() => readJson(ATLAS_URL));
  return { name: 'Atlas', screenings: atlasScreenings(source) };
}

// A cinema that fails leaves the whole chain out of this run, rather than a chain shown with
// some of its cinemas silently gone.
async function cinemark(): Promise<ChainRead> {
  const ask = (path: string) =>
    politely(() => readJson(`${CINEMARK_API}/${path}`, fetch, CINEMARK_HEADERS));
  const missing = { name: 'Cinemark Hoyts', screenings: null };
  const theaters = cinemarkTheaters(await ask('theaters'));
  const movies = cinemarkMovies(await ask('movies'));
  if (!theaters || !movies) return missing;
  const screenings: ChainScreening[] = [];
  for (const theater of theaters) {
    const sessions = cinemarkScreenings(
      theater,
      await ask(`showtimes?theater=${theater.id}`),
      movies,
    );
    if (!sessions) return missing;
    screenings.push(...sessions);
  }
  return { name: 'Cinemark Hoyts', screenings };
}

const films = readJsonFile(readFileSync('catalog/films.json.gz')) as CatalogFilm[];
const spanish = readJsonFile(readFileSync('catalog/spanish-titles.json.gz')) as Record<
  string,
  string[]
>;
const catalog = films.map((f) => ({
  ...f,
  otherTitles: [...f.otherTitles, ...(spanish[f.id] ?? [])],
}));

const token = process.env.TMDB_TOKEN;
const findTmdb = token
  ? (title: string, year: number | null) => politely(() => tmdbIdFor(title, year, token))
  : async () => null;

// The page shows a week from its own today; one day more covers the hours until the next run.
// Chains list presales weeks ahead, which only make the file heavier.
const today = dayInBuenosAires(new Date());
const until = daysAfter(today, DAYS);
const within = (chain: ChainRead): ChainRead => ({
  ...chain,
  screenings: chain.screenings?.filter((s) => s.day >= today && s.day <= until) ?? null,
});

const days = Array.from({ length: DAYS + 1 }, (_, n) => daysAfter(today, n));
const apiUrl = process.env.CINEMA_API_URL;
const read = apiUrl
  ? await readCinemaApi(apiUrl, days, (url) => politely(() => readJson(url)))
  : { chains: [within(await atlas()), within(await cinemark())], places: {}, updated: new Date() };
if (!read) {
  console.error('cinema-api could not be read: the last file stays');
  process.exit(1);
}
const { chains, places, updated } = read;
const file = await ownFileFrom(chains, catalog, findTmdb, updated, places);
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/showtimes.json`, `${JSON.stringify(file)}\n`);

// Counts only: what a cinema lists is public, but the log stays short.
for (const chain of chains) {
  console.log(
    `${chain.name}: ${chain.screenings === null ? 'not read' : `${chain.screenings.length} screenings`}`,
  );
}
const recognized = file.films.filter((f) => f.catalog !== null).length;
console.log(`${file.films.length} films, ${recognized} recognized in the catalog`);
// With no chain read there is nothing to publish: the workflow keeps the last file.
if (file.missing.length === chains.length) process.exit(1);
