// Asks Wikidata for the names of the people, genres and countries of the most rated films,
// so a similar film can say why in words. Writes data/catalog/labels.json, which git ignores.
// Run it with `npm run labels`, after `npm run catalog` and `npm run population`. Wikidata is
// CC0. Answers are cached in data/catalog/cache/; pass --fresh to ask for everything again.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { shippedBytes } from '#adapters/json-file.ts';
import type { ReferencePopulation } from '#adapters/movielens/population.ts';
import { readLabels } from '#adapters/wikidata/labels.ts';
import { labelsQuery } from '#adapters/wikidata/queries.ts';
import { queryService } from '#adapters/wikidata/query-service.ts';
import { ATTRIBUTES, type CatalogFilm } from '#domain/catalog.ts';

const OUT = 'data/catalog';
const POPULATION = 'data/population/reference.json';
// Enough ids per query to keep the number of queries low, few enough to keep the URL short.
const PER_QUERY = 300;

for (const [file, hint] of [
  [join(OUT, 'films.json'), 'run `npm run catalog` first'],
  [POPULATION, 'run `npm run population` first'],
] as const) {
  if (!existsSync(file)) {
    console.error(`${file} is missing: ${hint}`);
    process.exit(1);
  }
}

const catalog: CatalogFilm[] = JSON.parse(readFileSync(join(OUT, 'films.json'), 'utf8'));
const { popular }: ReferencePopulation = JSON.parse(readFileSync(POPULATION, 'utf8'));
if (!popular) {
  console.error('the population file has no list of popular films: run `npm run population` again');
  process.exit(1);
}
const byId = new Map(catalog.map((film) => [film.id, film]));
const wanted = new Set<string>();
for (const id of popular) {
  const film = byId.get(id);
  if (film)
    for (const attribute of ATTRIBUTES) for (const item of film[attribute]) wanted.add(item);
}
// Wikidata gives an unknown value, such as an uncredited actor, an anonymous id with no name.
const ids = [...wanted].filter((id) => /^Q\d+$/.test(id)).sort();
const anonymous = wanted.size - ids.length;

const { ask } = queryService(join(OUT, 'cache'), process.argv.includes('--fresh'));
const labels = new Map<string, string>();
const batches = Math.ceil(ids.length / PER_QUERY);
for (let b = 0; b < batches; b++) {
  const batch = ids.slice(b * PER_QUERY, (b + 1) * PER_QUERY);
  if (b % 20 === 0) console.log(`${b + 1}/${batches}`);
  for (const [id, label] of readLabels(await ask(labelsQuery(batch), `labels ${b + 1}`))) {
    labels.set(id, label);
  }
}
// Sorted by id, so two runs over the same answers write the same file.
const out = Object.fromEntries([...labels].sort(([a], [b]) => (a < b ? -1 : 1)));
const json = `${JSON.stringify(out)}\n`;
writeFileSync(join(OUT, 'labels.json'), json);
// The copy that ships with the app. Wikidata is CC0, so it is committed like the catalog.
writeFileSync('catalog/labels.json.gz', shippedBytes(json));
console.log(`\nWrote ${labels.size} names of ${ids.length} ids to ${join(OUT, 'labels.json')}`);
console.log(`  left out: ${anonymous} unknown values, which have no name`);
