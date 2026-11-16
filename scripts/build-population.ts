// Builds the reference population from MovieLens 32M and writes it to data/population/, which
// git ignores. Run it with `npm run population`, after `npm run catalog`.
//
// It expects the dataset unzipped in data/movielens/ml-32m/. What it writes ships under the
// MovieLens license conditions, not under the license of this repo: the notice next to the
// file says so, with the conditions copied from the dataset's own README.
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import {
  CITATION,
  filmsByMovieId,
  peopleFrom,
  populationBuilder,
  SOURCE,
} from '#adapters/movielens/population.ts';
import { seededRandom } from '#adapters/random/seeded-random.ts';

const DATASET = 'data/movielens/ml-32m';
const CATALOG = 'data/catalog/films.json';
const OUT = 'data/population';
// Fixed, so two runs over the same dataset keep the same people for the base rate.
const SEED = 20261116;

for (const [file, hint] of [
  [CATALOG, 'run `npm run catalog` first'],
  [join(DATASET, 'ratings.csv'), `unzip ml-32m.zip from grouplens.org into ${DATASET}`],
] as const) {
  if (!existsSync(file)) {
    console.error(`${file} is missing: ${hint}`);
    process.exit(1);
  }
}

/** The usage license of the dataset, word for word from its README. */
function licenseConditions(): string {
  const readme = readFileSync(join(DATASET, 'README.txt'), 'utf8');
  const from = readme.indexOf('Usage License');
  const to = readme.indexOf('Further Information About GroupLens');
  if (from < 0 || to < from) throw new Error('the dataset README has no usage license section');
  return readme.slice(from, to).trim();
}

const catalog: { id: string; imdbId: string | null }[] = JSON.parse(readFileSync(CATALOG, 'utf8'));
const links = readFileSync(join(DATASET, 'links.csv'), 'utf8');
const films = filmsByMovieId(links, catalog);
console.log(
  `${films.size} of ${links.trim().split('\n').length - 1} MovieLens films are in the catalog`,
);

const builder = populationBuilder(seededRandom(SEED));
const lines = createInterface({ input: createReadStream(join(DATASET, 'ratings.csv')) });
let people = 0;
for await (const ratings of peopleFrom(lines, films)) {
  builder.addPerson(ratings);
  people += 1;
  if (people % 50_000 === 0) console.log(`  ${people} people read`);
}

const reference = builder.build();
const { summary } = reference;
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'reference.json'), `${JSON.stringify(reference)}\n`);
writeFileSync(
  join(OUT, 'NOTICE.md'),
  `# Notice

\`reference.json\` is a transformation of the ${SOURCE} dataset of GroupLens Research. It holds
aggregates only: per film, a general score and a spread; no person and no single rating.

It is distributed under the license conditions of that dataset, copied below from its README,
and not under the license of the afinidad source code. Neither the University of Minnesota nor
the GroupLens Research Group endorses afinidad.

${CITATION}

## From the README of the dataset

${licenseConditions()}
`,
);

const share = (part: number, whole: number) => `${((100 * part) / whole).toFixed(1)}%`;
console.log(`\nWrote ${summary.films} films to ${join(OUT, 'reference.json')}`);
console.log(`  people: ${summary.people} of ${people}; the rest rate everything the same`);
console.log(
  `  ratings of films in the catalog: ${summary.matchedRatings} of ${summary.ratings} (${share(summary.matchedRatings, summary.ratings)})`,
);
console.log(`  films with at least ${summary.minRatings} ratings: ${summary.films}`);
console.log(`  typical spread of a film: ${summary.typicalSpread}`);
console.log(
  `  pairs agree on ${share(summary.baseAgreement, 1)} of their films in common, over ${summary.pairs} pairs with ${summary.minInCommon} or more`,
);
