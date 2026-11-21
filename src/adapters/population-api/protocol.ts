// What travels from the server to the browser so the compatibility can be computed there.
// The browser asks for the whole reference population and sends nothing: neither history
// reaches the server. The answer is data from outside and is checked field by field.
import { readCatalogFilm } from '#adapters/catalog-api/protocol.ts';
import type { CatalogFilm } from '#domain/catalog.ts';
import type { ProfilePriorSettings } from '#domain/profile-agreement.ts';
import { KINDS, type TasteSettings } from '#domain/taste-profile.ts';
import type { Population } from '#ports/population.ts';

export const POPULATION_PATH = '/api/population';
/** The films recommendations come from: the most rated of the population, from the catalog. */
export const CANDIDATE_POOL_PATH = '/api/population/films';

/** The answer: the reference population with its citation, and the reference catalog films. */
export interface PopulationBody {
  source: string;
  citation: string;
  baseAgreement: number;
  typicalSpread: number;
  films: Record<string, [score: number, spread: number]>;
  taste: TasteSettings;
  compatibility: ProfilePriorSettings;
  pairs: number[];
  /** The catalog films the two taste profiles are compared on. */
  reference: CatalogFilm[];
}

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isNumber = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isPositive = (x: unknown): x is number => isNumber(x) && x > 0;
const isShare = (x: unknown): x is number => isNumber(x) && x >= 0 && x <= 1;

function readTaste(x: unknown): TasteSettings | null {
  if (!isObject(x) || !isObject(x.strengths) || !isPositive(x.noise)) return null;
  const strengths = {} as TasteSettings['strengths'];
  for (const kind of KINDS) {
    const strength = x.strengths[kind];
    if (!isPositive(strength)) return null;
    strengths[kind] = strength;
  }
  return { strengths, noise: x.noise };
}

function readCompatibility(x: unknown): ProfilePriorSettings | null {
  if (!isObject(x) || !isObject(x.line) || !isPositive(x.strength)) return null;
  const { profileMean, agreementMean, slope } = x.line;
  if (!isShare(profileMean) || !isShare(agreementMean) || !isNumber(slope)) return null;
  return { line: { profileMean, agreementMean, slope }, strength: x.strength };
}

/** The population and its reference films, or null if the answer is not one. */
export function readPopulationResponse(
  body: unknown,
): { population: Population; reference: CatalogFilm[] } | null {
  if (!isObject(body) || !isShare(body.baseAgreement) || !isPositive(body.typicalSpread)) {
    return null;
  }
  const taste = readTaste(body.taste);
  const compatibility = readCompatibility(body.compatibility);
  if (!taste || !compatibility) return null;
  if (!Array.isArray(body.pairs) || !body.pairs.every(isShare)) return null;
  if (!isObject(body.films) || !Array.isArray(body.reference)) return null;
  const films = new Map<string, { score: number; spread: number }>();
  for (const [id, film] of Object.entries(body.films)) {
    if (!Array.isArray(film) || film.length !== 2) return null;
    const [score, spread] = film;
    if (!isNumber(score) || !isPositive(spread)) return null;
    films.set(id, { score, spread });
  }
  const reference: CatalogFilm[] = [];
  for (const item of body.reference) {
    const film = readCatalogFilm(item);
    if (!film) return null;
    reference.push(film);
  }
  const pairs = body.pairs as number[];
  return {
    population: {
      baseAgreement: body.baseAgreement,
      typicalSpread: body.typicalSpread,
      taste,
      compatibility,
      referenceFilms: reference.map((film) => film.id),
      pairs,
      film: (id) => films.get(id) ?? null,
    },
    reference,
  };
}

/** One part of the candidate films, and how many parts the whole list takes. */
export interface CandidatePoolBody {
  films: CatalogFilm[];
  parts: number;
}

export const candidatePoolPath = (part: number) => `${CANDIDATE_POOL_PATH}?part=${part}`;
// More parts than this is not an answer of ours.
const MAX_PARTS = 40;

/** A part of the candidate films, or null if the answer is not one. */
export function readCandidatePoolResponse(body: unknown): CandidatePoolBody | null {
  if (!isObject(body) || !Array.isArray(body.films)) return null;
  const { parts } = body;
  if (typeof parts !== 'number' || !Number.isInteger(parts) || parts < 1 || parts > MAX_PARTS) {
    return null;
  }
  const films: CatalogFilm[] = [];
  for (const item of body.films) {
    const film = readCatalogFilm(item);
    if (!film) return null;
    films.push(film);
  }
  return { films, parts };
}
