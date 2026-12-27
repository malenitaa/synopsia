// Builds the film catalog from the Wikidata query service and writes it to data/catalog/,
// which git ignores, and compressed to catalog/films.json.gz, which ships with the app and is
// committed (Wikidata is CC0), and the Spanish titles apart, to catalog/spanish-titles.json.gz,
// for the showtimes job. Run it with `npm run catalog`. It takes several minutes: it
// sends about 150 queries, one at a time, waiting between them.
//
// Answers are cached in data/catalog/cache/, so a run that stops can be resumed. Pass --fresh
// to ask for everything again.
//
// Wikidata changes between two builds, and some edits are mistakes. The run ends with the films
// the catalog that was there recognized and the new one does not: read that list before
// committing, put it in the pull request, and keep right what is wrong in Wikidata in
// src/adapters/wikidata/corrections.ts.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readJsonFile, shippedBytes } from '#adapters/json-file.ts';
import type { ReferencePopulation } from '#adapters/movielens/population.ts';
import { buildCatalog, type SetAnswers, spanishTitlesFrom } from '#adapters/wikidata/catalog.ts';
import { ASKED_BY_ID, CORRECTIONS, withCorrections } from '#adapters/wikidata/corrections.ts';
import {
  attributeQuery,
  filmSets,
  filmsQuery,
  type Selection,
  spanishTitlesQuery,
  titlesQuery,
} from '#adapters/wikidata/queries.ts';
import { queryService } from '#adapters/wikidata/query-service.ts';
import { ATTRIBUTES, type Attribute, type CatalogFilm } from '#domain/catalog.ts';
import { lostFilms } from '#domain/catalog-changes.ts';

const OUT = 'data/catalog';
const SHIPPED = 'catalog/films.json.gz';
const SPANISH = 'catalog/spanish-titles.json.gz';
const { ask } = queryService(join(OUT, 'cache'), process.argv.includes('--fresh'));

const name = (set: Selection) =>
  'ids' in set
    ? 'films asked by id'
    : `${set.class} ${set.minSitelinks}-${set.maxSitelinks}${set.year === undefined ? '' : ` ${set.year}`}`;

async function answersFor(set: Selection): Promise<SetAnswers> {
  const films = await ask(filmsQuery(set), `${name(set)} films`);
  const titles = await ask(titlesQuery(set), `${name(set)} titles`);

  const attributes = {} as Record<Attribute, string>;
  for (const attribute of ATTRIBUTES) {
    attributes[attribute] = await ask(attributeQuery(set, attribute), `${name(set)} ${attribute}`);
  }
  return { films, titles, attributes };
}

const sets: Selection[] = [...filmSets(new Date().getFullYear()), { ids: ASKED_BY_ID }];
const answers: SetAnswers[] = [];
const spanishAnswers: string[] = [];
for (const [i, set] of sets.entries()) {
  console.log(`${i + 1}/${sets.length} ${name(set)}`);
  answers.push(await answersFor(set));
  spanishAnswers.push(await ask(spanishTitlesQuery(set), `${name(set)} Spanish titles`));
}

const { films: asAnswered, summary } = buildCatalog(answers);
const films = withCorrections(asAnswered, CORRECTIONS);
const lost = lostFilms(readJsonFile(readFileSync(SHIPPED)) as CatalogFilm[], films);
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

// The films with most ratings go first: they are the ones people are most likely to log.
const { popular } = readJsonFile(
  readFileSync('movielens/reference.json.gz'),
) as ReferencePopulation;
const rank = new Map(popular?.map((id, i) => [id, i]));
const rankOf = (id: string) => rank.get(id) ?? rank.size;
lost.sort((a, b) => rankOf(a.before.id) - rankOf(b.before.id));
console.log(`\nNo longer recognized by the title and year they had: ${lost.length}`);
for (const { before, after, reason } of lost) {
  const now = after === null ? '' : `, now ${after.title} (${after.year})`;
  console.log(`  ${reason}: ${before.id} ${before.title} (${before.year})${now}`);
}
