// Builds the reference population from MovieLens 32M and writes it to data/population/, which
// git ignores. Run it with `npm run population`, after `npm run catalog`.
//
// It expects the dataset unzipped in data/movielens/ml-32m/. What it writes ships under the
// MovieLens license conditions, not under the license of this repo: the notice next to the
// file says so, with the conditions copied from the dataset's own README.
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { shippedBytes } from '#adapters/json-file.ts';
import {
  asPopulation,
  CITATION,
  filmsByMovieId,
  peopleFrom,
  populationBuilder,
  SOURCE,
  type ValidationReport,
} from '#adapters/movielens/population.ts';
import { seededRandom } from '#adapters/random/seeded-random.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import { fitCompatibility } from '#domain/fit-compatibility.ts';
import { fitTaste, type HeldOutPerson } from '#domain/fit-taste.ts';
import type { Kind } from '#domain/taste-profile.ts';

const DATASET = 'data/movielens/ml-32m';
const CATALOG = 'data/catalog/films.json';
const OUT = 'data/population';
const SHIPPED = 'movielens';
// Fixed, so two runs over the same dataset keep the same people for the base rate.
const SEED = 20261116;
// Where the search for the prior strengths starts: what the prototype found on the small
// MovieLens dataset.
const START: Record<Kind, number> = {
  genres: 2,
  cast: 2,
  directors: 5,
  decades: 10,
  countries: 10,
  composers: 50,
};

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

const catalog: CatalogFilm[] = JSON.parse(readFileSync(CATALOG, 'utf8'));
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

const built = builder.build();
const { summary } = built;

// The taste profile is fitted on the people whose ratings were partly held out.
const byId = new Map(catalog.map((film) => [film.id, film]));
const withFilms = (part: { film: string; value: number }[]) =>
  part.flatMap(({ film, value }) => {
    const found = byId.get(film);
    return found ? [{ film: found, value }] : [];
  });
const heldOut: HeldOutPerson[] = builder.heldOut().map((person) => ({
  seen: withFilms(person.seen).map((rating) => ({ ...rating, weight: 1 })),
  validation: withFilms(person.validation),
  test: withFilms(person.test),
}));
console.log(`\nFitting the taste profile on ${heldOut.length} people`);
const started = performance.now();
const fit = fitTaste(heldOut, asPopulation(built), START);
const minutes = ((performance.now() - started) / 60_000).toFixed(1);
const referenceFilms = built.reference.flatMap((id) => {
  const film = byId.get(id);
  return film ? [film] : [];
});
console.log(`Fitting where pairs start, on ${referenceFilms.length} reference films`);
const pairs = fitCompatibility(
  heldOut,
  asPopulation(built),
  fit.settings,
  referenceFilms,
  // Its own stream, so the split of pairs does not depend on what came before.
  seededRandom(SEED + 1),
  { minInCommon: summary.minInCommon },
);
// Each sampled pair as it would be shown: starting where the average pair does, worth as many
// films as was fitted, moved by its films in common.
const tableOfPairs = builder.tableOfPairs({
  mean: summary.baseAgreement,
  strength: pairs.settings.strength,
});
const reference = {
  ...built,
  taste: fit.settings,
  compatibility: pairs.settings,
  pairs: tableOfPairs,
};
mkdirSync(OUT, { recursive: true });
const referenceJson = `${JSON.stringify(reference)}\n`;
writeFileSync(join(OUT, 'reference.json'), referenceJson);
const report: ValidationReport = {
  ratings: { validation: fit.validation, test: fit.test, baselines: fit.baselines },
  pairs: pairs.evaluation,
};
writeFileSync(join(OUT, 'validation.json'), `${JSON.stringify(report, null, 2)}\n`);
const notice = `# Notice

The files in this folder are transformations of the ${SOURCE} dataset of GroupLens Research.
They hold aggregates only, no person and no single rating:

- \`reference.json\`: per film, a general score and a spread; for all of it, a few totals,
  the most rated films, the settings of the taste profile and of where the compatibility of a
  pair starts, and the compatibility at each percentile of a sample of pairs.
- \`similar.json\`, written by \`npm run similar\`: for each of the most rated films, the
  films people rate the same way, how many people rated both and what share of them agreed.
- \`rarity.json\`, written by \`npm run rarity\`: for each director and cast member, how
  many people rated three or more of their films above their own mean, when 20 people or more
  did.

They are distributed under the license conditions of that dataset, copied below from its
README, and not under the license of the synopsia source code. They ship with the app
compressed, as \`.json.gz\`. synopsia uses them for no commercial purpose. Neither the
University of Minnesota nor the GroupLens Research Group endorses synopsia.

${CITATION}

## From the README of the dataset

${licenseConditions()}
`;
writeFileSync(join(OUT, 'NOTICE.md'), notice);
// The copies that ship with the app, in a folder of their own with the notice.
mkdirSync(SHIPPED, { recursive: true });
writeFileSync(join(SHIPPED, 'reference.json.gz'), shippedBytes(referenceJson));
writeFileSync(join(SHIPPED, 'NOTICE.md'), notice);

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
console.log(
  `  taste profile fitted in ${minutes} min on ${summary.heldOutRatings} held-out ratings`,
);
console.log(`  prior strengths: ${JSON.stringify(fit.settings.strengths)}`);
console.log(`  noise: ${fit.settings.noise.toFixed(4)}`);
const rmse = (n: number) => n.toFixed(4);
console.log(
  `  test error: person mean ${rmse(fit.baselines.personMean)} · film in general ${rmse(fit.baselines.film)} · profile ${rmse(fit.test.rmse)} on ${fit.test.ratings} ratings`,
);
console.log(
  `  validation error: profile ${rmse(fit.validation.rmse)} on ${fit.validation.ratings} ratings`,
);
console.log(
  `  inside the 90% interval: ${(100 * fit.test.inside).toFixed(1)}% of the test ratings`,
);
const { evaluation } = pairs;
const { line } = pairs.settings;
console.log(
  `  line of the profiles: mean ${line.profileMean.toFixed(4)} → ${line.agreementMean.toFixed(4)}, slope ${line.slope.toFixed(3)} · a start worth ${pairs.settings.strength} films`,
);
console.log(
  `  Brier on ${evaluation.hidden} hidden films of ${evaluation.pairs} pairs: base rate ${evaluation.baseBrier.toFixed(5)} · base rate + films in common ${evaluation.flatBrier.toFixed(5)} · profiles + films in common ${evaluation.brier.toFixed(5)}`,
);
console.log(
  `  table of pairs: 5% of pairs below ${tableOfPairs[5]} · half below ${tableOfPairs[50]} · 95% below ${tableOfPairs[95]}`,
);
console.log(`  calibration error: ${(100 * evaluation.calibrationError).toFixed(2)} points`);
for (const bin of evaluation.calibration) {
  console.log(
    `    said ${(100 * bin.said).toFixed(1)}% · happened ${(100 * bin.happened).toFixed(1)}% · weight ${bin.weight.toFixed(0)}`,
  );
}
