// The server side of how common a match is: the same answer for everyone.
import type { PeopleTable } from '#domain/in-common.ts';

/** The file `npm run rarity` writes. */
export type RarityFile = PeopleTable & { citation: string };

export type RarityAnswer =
  | { status: 200; body: PeopleTable }
  | { status: 503; body: { error: 'rarity-unavailable' } };

/** `file` is null when it could not be loaded. */
export function answerRarity(file: RarityFile | null): RarityAnswer {
  if (!file) return { status: 503, body: { error: 'rarity-unavailable' } };
  const { people, minFilms, minPeople, counts } = file;
  return { status: 200, body: { people, minFilms, minPeople, counts } };
}
