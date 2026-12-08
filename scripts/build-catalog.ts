// Builds the film catalog from the Wikidata query service and writes it to data/catalog/,
// which git ignores, and compressed to catalog/films.json.gz, which ships with the app and is
// committed (Wikidata is CC0), and the Spanish titles apart, to catalog/spanish-titles.json.gz,
// for the showtimes job. Run it with `npm run catalog`. It takes several minutes: it
// sends about 150 queries, one at a time, waiting between them.
//
// Answers are cached in data/catalog/cache/, so a run that stops can be resumed. Pass --fresh
// to ask for everything again.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { shippedBytes } from '#adapters/json-file.ts';
import { buildCatalog, type SetAnswers, spanishTitlesFrom } from '#adapters/wikidata/catalog.ts';
import {
  attributeQuery,
  type FilmSet,
  filmSets,
  filmsQuery,
  spanishTitlesQuery,
  titlesQuery,
} from '#adapters/wikidata/queries.ts';
import { queryService } from '#adapters/wikidata/query-service.ts';
import { ATTRIBUTES, type Attribute } from '#domain/catalog.ts';

const OUT = 'data/catalog';
const SHIPPED = 'catalog/films.json.gz';
const SPANISH = 'catalog/spanish-titles.json.gz';
const { ask } = queryService(join(OUT, 'cache'), process.argv.includes('--fresh'));

const name = (set: FilmSet) =>
  `${set.class} ${set.minSitelinks}-${set.maxSitelinks}${set.year === undefined ? '' : ` ${set.year}`}`;

async function answersFor(set: FilmSet): Promise<SetAnswers> {
  const films = await ask(filmsQuery(set), `${name(set)} films`);
  const titles = await ask(titlesQuery(set), `${name(set)} titles`);

  const attributes = {} as Record<Attribute, string>;
  for (const attribute of ATTRIBUTES) {
    attributes[attribute] = await ask(attributeQuery(set, attribute), `${name(set)} ${attribute}`);
  }
  return { films, titles, attributes };
}

const sets = filmSets(new Date().getFullYear());
const answers: SetAnswers[] = [];
const spanishAnswers: string[] = [];
for (const [i, set] of sets.entries()) {
  console.log(`${i + 1}/${sets.length} ${name(set)}`);
  answers.push(await answersFor(set));
  spanishAnswers.push(await ask(spanishTitlesQuery(set), `${name(set)} Spanish titles`));
}

const { films, summary } = buildCatalog(answers);
const json = `${JSON.stringify(films)}\n`;
writeFileSync(join(OUT, 'films.json'), json);
// The same bytes for the same catalog, so a rebuild with no changes leaves git clean.
writeFileSync(SHIPPED, shippedBytes(json));
const spanish = `${JSON.stringify(spanishTitlesFrom(spanishAnswers, films))}\n`;
writeFileSync(join(OUT, 'spanish-titles.json'), spanish);
writeFileSync(SPANISH, shippedBytes(spanish));
writeFileSync(join(OUT, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);

const share = (n: number) => `${n} (${((100 * n) / summary.films).toFixed(1)}%)`;
console.log(`\nWrote ${summary.films} films to ${join(OUT, 'films.json')} and ${SHIPPED}`);
console.log(`  only a multilingual label: ${share(summary.titledByMulOnly)}`);
console.log(`  left out for having no title: ${summary.withoutTitle}`);
console.log(`  year: ${share(summary.withYear)}`);
console.log(`  IMDb id: ${share(summary.withImdbId)} · TMDB id: ${share(summary.withTmdbId)}`);
for (const attribute of ATTRIBUTES) {
  console.log(`  ${attribute}: ${share(summary.withAttribute[attribute])}`);
}
