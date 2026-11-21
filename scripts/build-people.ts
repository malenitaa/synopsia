// Asks Wikidata for the TMDB id of the directors and cast whose names ship with the app, so
// their photo can be shown. Writes data/catalog/people.json, which git ignores, and the copy
// that ships with the app. Run it with `npm run people`, after `npm run labels`. Wikidata is
// CC0. Answers are cached in data/catalog/cache/; pass --fresh to ask for everything again.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { shippedBytes } from '#adapters/json-file.ts';
import { readTmdbPeople } from '#adapters/wikidata/people.ts';
import { tmdbPeopleQuery } from '#adapters/wikidata/queries.ts';
import { queryService } from '#adapters/wikidata/query-service.ts';
import type { CatalogFilm } from '#domain/catalog.ts';

const OUT = 'data/catalog';
// Enough ids per query to keep the number of queries low, few enough to keep the URL short.
const PER_QUERY = 300;

for (const file of [join(OUT, 'films.json'), join(OUT, 'labels.json')]) {
  if (!existsSync(file)) {
    console.error(`${file} is missing: run \`npm run catalog\` and \`npm run labels\` first`);
    process.exit(1);
  }
}

const catalog: CatalogFilm[] = JSON.parse(readFileSync(join(OUT, 'films.json'), 'utf8'));
const labels: Record<string, string> = JSON.parse(readFileSync(join(OUT, 'labels.json'), 'utf8'));
// Only people the app can name: a photo goes next to a name, never alone.
const wanted = new Set<string>();
for (const film of catalog) {
  for (const person of [...film.directors, ...film.cast]) {
    if (Object.hasOwn(labels, person)) wanted.add(person);
  }
}
const ids = [...wanted].filter((id) => /^Q\d+$/.test(id)).sort();

const { ask } = queryService(join(OUT, 'cache'), process.argv.includes('--fresh'));
const people = new Map<string, string>();
const batches = Math.ceil(ids.length / PER_QUERY);
for (let b = 0; b < batches; b++) {
  const batch = ids.slice(b * PER_QUERY, (b + 1) * PER_QUERY);
  if (b % 20 === 0) console.log(`${b + 1}/${batches}`);
  for (const [id, tmdb] of readTmdbPeople(await ask(tmdbPeopleQuery(batch), `people ${b + 1}`))) {
    people.set(id, tmdb);
  }
}
// Sorted by id, so two runs over the same answers write the same file.
const out = Object.fromEntries([...people].sort(([a], [b]) => (a < b ? -1 : 1)));
const json = `${JSON.stringify(out)}\n`;
writeFileSync(join(OUT, 'people.json'), json);
// The copy that ships with the app. Wikidata is CC0, so it is committed like the catalog.
writeFileSync('catalog/people.json.gz', shippedBytes(json));
console.log(
  `\nWrote the TMDB id of ${people.size} of ${ids.length} people to ${join(OUT, 'people.json')}`,
);
