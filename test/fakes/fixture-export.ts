import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const FIXTURE = 'test/fixtures/letterboxd';

/** The synthetic Letterboxd export, as relative path → bytes, optionally inside a folder. */
export function fixtureFiles(prefix = ''): Map<string, Uint8Array> {
  const files = new Map<string, Uint8Array>();
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else files.set(prefix + relative(FIXTURE, path), new Uint8Array(readFileSync(path)));
    }
  };
  walk(FIXTURE);
  return files;
}
