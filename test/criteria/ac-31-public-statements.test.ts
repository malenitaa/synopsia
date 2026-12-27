import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// A sentence can be cut by the line width of the file, so the breaks are taken out.
const textOf = (file: string) => readFileSync(file, 'utf8').replace(/\s+/g, ' ');

describe('AC-31 · what the public documents say', () => {
  it('given the README and SECURITY.md, when they say what exists, then the showtimes do and a link that shares a result does not', () => {
    const readme = textOf('README.md');
    expect(readme).not.toMatch(/soon, from the Buenos Aires|Showtimes and people .* still to come/);
    expect(readme).not.toContain('The share link');
    expect(textOf('SECURITY.md')).not.toContain('That link carries the result');
  });

  it('given a public Letterboxd profile, when SECURITY.md says what is read from it, then it names the likes too', () => {
    const [, section = ''] = textOf('SECURITY.md').split('## What it reads from Letterboxd');
    expect(section.split(' ## ')[0]).toMatch(/film names, years, star ratings and likes/);
  });
});
