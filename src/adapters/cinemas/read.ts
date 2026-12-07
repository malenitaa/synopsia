// How the scheduled job reads a cinema (ADR-0023): one request, saying who it is and how to
// reach us, and nothing to get around a refusal. A block, a challenge page or anything that is
// not JSON makes the read fail, and that chain is left out of this run.
import { textUpTo } from '#adapters/sitedigo/read.ts';

export const JOB_USER_AGENT =
  'synopsia (+https://github.com/malenitaa/synopsia): reads the showtimes a few times a day for its Buenos Aires showtimes page';

const MAX_BYTES = 16 * 1024 * 1024;

/** The parsed answer, or null when it could not be read, whatever the reason. */
export async function readJson(
  url: string,
  send: typeof fetch = fetch,
  headers: Record<string, string> = {},
): Promise<unknown | null> {
  try {
    const response = await send(url, {
      headers: { ...headers, 'user-agent': JOB_USER_AGENT, accept: 'application/json' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) return null;
    const text = await textUpTo(response, MAX_BYTES);
    return text === null ? null : (JSON.parse(text) as unknown);
  } catch {
    return null;
  }
}
