// Builds the film catalog from the Wikidata query service and writes it to data/catalog/,
// which git ignores. Run it with `npm run catalog`. It takes several minutes: it sends about
// 130 queries, one at a time, waiting between them.
//
// Answers are cached in data/catalog/cache/, so a run that stops can be resumed. Pass --fresh
// to ask for everything again.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildCatalog, type SetAnswers } from '#adapters/wikidata/catalog.ts';
import {
  attributeQuery,
  type FilmSet,
  filmSets,
  filmsQuery,
  titlesQuery,
} from '#adapters/wikidata/queries.ts';
import { ATTRIBUTES, type Attribute } from '#domain/catalog.ts';

const ENDPOINT = 'https://query.wikidata.org/sparql';
const OUT = 'data/catalog';
const CACHE = join(OUT, 'cache');
// Wikidata asks automated clients to say who they are. Set CATALOG_USER_AGENT to add a contact.
const USER_AGENT = process.env.CATALOG_USER_AGENT ?? 'film-catalog-builder/0.1';
const WAIT_BETWEEN_QUERIES_MS = 1000;
const TIMEOUT_MS = 90_000;
const ATTEMPTS = 4;
const FRESH = process.argv.includes('--fresh');

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ask(query: string, what: string): Promise<string> {
  const file = join(CACHE, `${createHash('sha256').update(query).digest('hex').slice(0, 24)}.csv`);
  if (!FRESH && existsSync(file)) return readFileSync(file, 'utf8');

  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${ENDPOINT}?query=${encodeURIComponent(query)}`, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'text/csv' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      // An answer cut short by the service's time limit ends without a line break.
      if (!text.endsWith('\n')) throw new Error('truncated answer');
      writeFileSync(file, text);
      await sleep(WAIT_BETWEEN_QUERIES_MS);
      return text;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      if (attempt === ATTEMPTS) throw new Error(`${what}: ${reason}, after ${ATTEMPTS} attempts`);
      console.log(`  ${what}: ${reason}; trying again`);
      // Back off a little more each time, so a busy service is not hammered.
      await sleep(WAIT_BETWEEN_QUERIES_MS * 10 * attempt);
    }
  }
}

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

mkdirSync(CACHE, { recursive: true });
const sets = filmSets(new Date().getFullYear());
const answers: SetAnswers[] = [];
for (const [i, set] of sets.entries()) {
  console.log(`${i + 1}/${sets.length} ${name(set)}`);
  answers.push(await answersFor(set));
}

const { films, summary } = buildCatalog(answers);
writeFileSync(join(OUT, 'films.json'), `${JSON.stringify(films)}\n`);
writeFileSync(join(OUT, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);

const share = (n: number) => `${n} (${((100 * n) / summary.films).toFixed(1)}%)`;
console.log(`\nWrote ${summary.films} films to ${join(OUT, 'films.json')}`);
console.log(`  only a multilingual label: ${share(summary.titledByMulOnly)}`);
console.log(`  left out for having no title: ${summary.withoutTitle}`);
console.log(`  year: ${share(summary.withYear)}`);
console.log(`  IMDb id: ${share(summary.withImdbId)} · TMDB id: ${share(summary.withTmdbId)}`);
for (const attribute of ATTRIBUTES) {
  console.log(`  ${attribute}: ${share(summary.withAttribute[attribute])}`);
}
