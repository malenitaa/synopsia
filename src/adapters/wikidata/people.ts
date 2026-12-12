// Reads the TMDB person ids the Wikidata query service answers. An id is data, not
// instructions: it is only ever used as a number in a request to TMDB.
import { tableWithColumns } from '../csv.ts';

const id = (uri: string) => uri.slice(uri.lastIndexOf('/') + 1);

/** Each person with their TMDB id. A person with two keeps the first; one that is not a number is left out. */
export function readTmdbPeople(csv: string): Map<string, string> {
  const answer = tableWithColumns(csv, ['f', 'tmdb']);
  if (!answer.ok && 'unreadable' in answer) throw new Error(`people: unclosed CSV quote`);
  if (!answer.ok) throw new Error(`people: missing columns ${answer.missing.join(', ')}`);
  const people = new Map<string, string>();
  for (const row of answer.table.rows) {
    const person = row.f ? id(row.f) : '';
    const tmdb = row.tmdb ?? '';
    if (/^Q\d+$/.test(person) && /^\d+$/.test(tmdb) && !people.has(person)) {
      people.set(person, tmdb);
    }
  }
  return people;
}
