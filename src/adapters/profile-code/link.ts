// The profile code as a link: the same code, after the # of the address of the comparison.
// A browser never sends that part of an address, so the code still does not reach the server
// or its logs.
const MARK = '#code=';

export function codeLink(origin: string, code: string): string {
  return `${origin}/compare${MARK}${code}`;
}

/** The code an address carries after its #, or null when it carries none. */
export function codeInFragment(hash: string): string | null {
  if (!hash.startsWith(MARK) || hash.length === MARK.length) return null;
  return hash.slice(MARK.length);
}
