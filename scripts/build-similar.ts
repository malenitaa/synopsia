// Builds the table of films similar by how people rate them, from MovieLens 32M, and writes it
// to data/population/similar.json, which git ignores. Run it with `npm run similar`, after
// `npm run population`: it takes the most rated films from there.
//
// What it writes ships under the MovieLens license conditions, like the population file.
import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { shippedBytes } from '#adapters/json-file.ts';
import {
  CITATION,
  filmsByMovieId,
  peopleFrom,
  type ReferencePopulation,
  SOURCE,
} from '#adapters/movielens/population.ts';
import { similarFilmsBuilder } from '#adapters/movielens/similar-films.ts';
import type { CatalogFilm } from '#domain/catalog.ts';

const DATASET = 'data/movielens/ml-32m';
const CATALOG = 'data/catalog/films.json';
const OUT = 'data/population';
const SHIPPED = 'movielens';

for (const [file, hint] of [
  [CATALOG, 'run `npm run catalog` first'],
  [join(OUT, 'reference.json'), 'run `npm run population` first'],
  [join(DATASET, 'ratings.csv'), `unzip ml-32m.zip from grouplens.org into ${DATASET}`],
] as const) {
  if (!existsSync(file)) {
    console.error(`${file} is missing: ${hint}`);
    process.exit(1);
  }
}

const reference: ReferencePopulation = JSON.parse(
  readFileSync(join(OUT, 'reference.json'), 'utf8'),
);
if (!reference.popular) {
  console.error('the population file has no list of popular films: run `npm run population` again');
  process.exit(1);
}
const catalog: CatalogFilm[] = JSON.parse(readFileSync(CATALOG, 'utf8'));
const films = filmsByMovieId(readFileSync(join(DATASET, 'links.csv'), 'utf8'), catalog);

const started = performance.now();
const builder = similarFilmsBuilder(reference.popular);
const lines = createInterface({ input: createReadStream(join(DATASET, 'ratings.csv')) });
let people = 0;
for await (const ratings of peopleFrom(lines, films)) {
  builder.addPerson(ratings);
  people += 1;
  if (people % 50_000 === 0) console.log(`  ${people} people read`);
}
const table = builder.build();
const json = `${JSON.stringify({
  source: SOURCE,
  citation: CITATION,
  license:
    'A transformation of the MovieLens 32M dataset, distributed under its license conditions and not under the license of the afinidad source code.',
  ...table,
})}\n`;
writeFileSync(join(OUT, 'similar.json'), json);
// The copy that ships with the app, next to the notice of its license.
writeFileSync(join(SHIPPED, 'similar.json.gz'), shippedBytes(json));

const lists = Object.values(table.films);
const withSome = lists.filter((list) => list.length > 0).length;
const minutes = ((performance.now() - started) / 60_000).toFixed(1);
console.log(`\nWrote similar films for ${withSome} of ${lists.length} films in ${minutes} min`);
const raters = lists
  .flat()
  .map(([, , count]) => count)
  .sort((a, b) => a - b);
console.log(`  raters behind a pair: median ${raters[Math.floor(raters.length / 2)]}`);
