// What travels between the browser and the server to name the people a comparison shows. The
// browser sends only their Wikidata ids, which come from the catalog films it already asked
// for by title and year; never a rating. They go in the body, not in the address.
export const LABELS_PATH = '/api/labels';
/** No more ids than a comparison shows. */
export const MAX_IDS = 20;

const ID = /^Q\d+$/;
const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

/** The ids asked for, or null when the request is not exactly those ids. */
export function readLabelsRequest(body: unknown): string[] | null {
  if (!isObject(body) || Object.keys(body).length !== 1) return null;
  if (!Array.isArray(body.ids) || body.ids.length > MAX_IDS) return null;
  return body.ids.every((id) => typeof id === 'string' && ID.test(id)) ? body.ids : null;
}

/** The names, or null if the answer is not what it should be. */
export function readLabelsResponse(body: unknown): ReadonlyMap<string, string> | null {
  if (!isObject(body) || !isObject(body.names)) return null;
  const names = new Map<string, string>();
  for (const [id, name] of Object.entries(body.names)) {
    if (!ID.test(id) || typeof name !== 'string') return null;
    names.set(id, name);
  }
  return names;
}
