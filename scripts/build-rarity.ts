// Builds the table of how many people of MovieLens 32M rated three or more films of each
// director and cast member above their own mean, and writes it to data/population/rarity.json,
// which git ignores. Run it with `npm run rarity`. It counts; it fits nothing.
//
// What it writes ships under the MovieLens license conditions, like the population file.
import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { shippedBytes } from '#adapters/json-file.ts';
import { CITATION, filmsByMovieId, peopleFrom, SOURCE } from '#adapters/movielens/population.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { KINDS, MIN_FILMS } from '#domain/in-common.ts';
import { ownScale } from '#domain/own-scale.ts';

const DATASET = 'data/movielens/ml-32m';
const CATALOG = 'data/catalog/films.json';
const OUT = 'data/population';
const SHIPPED = 'movielens';
// Someone fewer people than this have is left out of the table: the app says "fewer than".
const MIN_PEOPLE = 20;

for (const [file, hint] of [
  [CATALOG, 'run `npm run catalog` first'],
  [join(DATASET, 'ratings.csv'), `unzip ml-32m.zip from grouplens.org into ${DATASET}`],
] as const) {
  if (!existsSync(file)) {
    console.error(`${file} is missing: ${hint}`);
    process.exit(1);
  }
}

const catalog: CatalogFilm[] = JSON.parse(readFileSync(CATALOG, 'utf8'));
const byId = new Map(catalog.map((film) => [film.id, film]));
const films = filmsByMovieId(readFileSync(join(DATASET, 'links.csv'), 'utf8'), catalog);

const started = performance.now();
const counts = new Map<string, number>();
const lines = createInterface({ input: createReadStream(join(DATASET, 'ratings.csv')) });
let people = 0;
for await (const ratings of peopleFrom(lines, films)) {
  // Their scale comes from everything they rated, also films the catalog lacks.
  const own = ownScale(ratings.map((r) => r.rating));
  const ofPerson = new Map<string, number>();
  let inCatalog = false;
  for (const { film, rating } of ratings) {
    const found = film === null ? undefined : byId.get(film);
    if (!found) continue;
    inCatalog = true;
    if (own(rating) <= 0) continue;
    for (const kind of KINDS) {
      for (const id of new Set(found[kind])) {
        const key = `${kind}:${id}`;
        ofPerson.set(key, (ofPerson.get(key) ?? 0) + 1);
      }
    }
  }
  if (!inCatalog) continue;
  people += 1;
  for (const [key, n] of ofPerson) {
    if (n >= MIN_FILMS) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  if (people % 50_000 === 0) console.log(`  ${people} people read`);
}

const kept = Object.fromEntries(
  [...counts].filter(([, n]) => n >= MIN_PEOPLE).sort(([a], [b]) => (a < b ? -1 : 1)),
);
const json = `${JSON.stringify({
  source: SOURCE,
  citation: CITATION,
  license:
    'A transformation of the MovieLens 32M dataset, distributed under its license conditions and not under the license of the synopsia source code.',
  people,
  minFilms: MIN_FILMS,
  minPeople: MIN_PEOPLE,
  counts: kept,
})}\n`;
writeFileSync(join(OUT, 'rarity.json'), json);
// The copy that ships with the app, next to the notice of its license.
const shipped = shippedBytes(json);
writeFileSync(join(SHIPPED, 'rarity.json.gz'), shipped);

const minutes = ((performance.now() - started) / 60_000).toFixed(1);
const keys = Object.keys(kept);
console.log(`\nCounted ${people} people in ${minutes} min; ${keys.length} people kept`);
for (const kind of KINDS) {
  console.log(`  ${kind}: ${keys.filter((k) => k.startsWith(`${kind}:`)).length}`);
}
console.log(
  `  ${(json.length / 1e6).toFixed(2)} MB, ${(shipped.length / 1e6).toFixed(2)} MB shipped`,
);
