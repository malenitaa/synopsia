// What travels from the server to the browser to say how common a match is: how many people
// of MovieLens rated three or more films of each director and cast member above their mean.
// The browser asks for it as a whole, so the request carries nothing about the person. The
// answer is data from outside and is checked field by field.
import type { PeopleTable } from '#domain/in-common.ts';

export const RARITY_PATH = '/api/rarity';

// A key is a kind and a Wikidata id, such as "directors:Q42".
const KEY = /^(directors|cast):Q\d+$/;

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isCount = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0;

/** The table, or null if the answer is not what it should be. */
export function readRarityResponse(body: unknown): PeopleTable | null {
  if (!isObject(body) || !isCount(body.people) || body.people === 0) return null;
  if (!isCount(body.minFilms) || !isCount(body.minPeople) || !isObject(body.counts)) return null;
  const counts: Record<string, number> = {};
  for (const [key, n] of Object.entries(body.counts)) {
    if (!KEY.test(key) || !isCount(n) || n > body.people) return null;
    counts[key] = n;
  }
  return { people: body.people, minFilms: body.minFilms, minPeople: body.minPeople, counts };
}
