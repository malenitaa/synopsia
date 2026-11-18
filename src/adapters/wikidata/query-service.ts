// Asks the Wikidata query service, one query at a time, with a cache on disk so a run that
// stops can be resumed. Used by the scripts that build the catalog and its labels.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ENDPOINT = 'https://query.wikidata.org/sparql';
// Wikidata asks automated clients to say who they are. Set CATALOG_USER_AGENT to add a contact.
const USER_AGENT = process.env.CATALOG_USER_AGENT ?? 'film-catalog-builder/0.1';
const WAIT_BETWEEN_QUERIES_MS = 1000;
const TIMEOUT_MS = 90_000;
const ATTEMPTS = 4;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Answers are cached in `cache`; with `fresh`, everything is asked for again. */
export function queryService(cache: string, fresh: boolean) {
  mkdirSync(cache, { recursive: true });
  async function ask(query: string, what: string): Promise<string> {
    const file = join(
      cache,
      `${createHash('sha256').update(query).digest('hex').slice(0, 24)}.csv`,
    );
    if (!fresh && existsSync(file)) return readFileSync(file, 'utf8');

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

  return { ask };
}
