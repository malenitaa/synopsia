import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The domain and its ports are tested without network and without frameworks: they only
// import each other, and use neither network nor unseeded randomness.
const INSIDE = [resolve('src/domain'), resolve('src/ports')];
const FORBIDDEN = /\b(fetch|XMLHttpRequest|WebSocket|localStorage|Math\.random)\b/;
const IMPORT = /(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(ts|js)$/.test(n) ? [p] : [];
  });
}

describe('architecture · isolated domain', () => {
  for (const file of INSIDE.flatMap(files)) {
    const name = relative(process.cwd(), file);
    const code = readFileSync(file, 'utf8');

    it(`${name} only imports from the domain and the ports`, () => {
      for (const m of code.matchAll(IMPORT)) {
        const path = m[1] ?? m[2] ?? '';
        const target = resolve(dirname(file), path);
        const relativeInside = path.startsWith('.') && INSIDE.some((d) => target.startsWith(d));
        const byAlias = path.startsWith('#domain/') || path.startsWith('#ports/');
        expect(relativeInside || byAlias, `imports "${path}"`).toBe(true);
      }
    });

    it(`${name} uses neither network nor unseeded randomness`, () => {
      expect(code).not.toMatch(FORBIDDEN);
    });
  }

  it('the domain and ports folders exist', () => {
    for (const d of INSIDE) expect(statSync(d).isDirectory()).toBe(true);
  });
});
