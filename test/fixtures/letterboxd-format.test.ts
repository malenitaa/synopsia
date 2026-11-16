import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Pins the format of the Letterboxd export as observed in a real export (2026-11).
// If Letterboxd changes the format, this test changes first and the fixture after.
const DIR = 'test/fixtures/letterboxd';

const HEADERS: Record<string, string> = {
  'watched.csv': 'Date,Name,Year,Letterboxd URI',
  'ratings.csv': 'Date,Name,Year,Letterboxd URI,Rating',
  'likes/films.csv': 'Date,Name,Year,Letterboxd URI',
  'diary.csv': 'Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date',
  'watchlist.csv': 'Date,Name,Year,Letterboxd URI',
};

// Quoted CSV: a field is quoted only if it has a comma or quotes, and "" is one quote.
function parse(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\r' && text[i + 1] === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else field += c;
  }
  return rows;
}

function read(file: string) {
  const raw = readFileSync(join(DIR, file));
  const text = raw.toString('utf8');
  const [header = [], ...rows] = parse(text);
  const col = (name: string) => {
    const j = header.indexOf(name);
    return rows.map((r) => r[j] ?? '');
  };
  return { raw, text, header, rows, col };
}

const keys = (f: ReturnType<typeof read>) =>
  f.rows.map((_, i) => `${f.col('Name')[i]}|${f.col('Year')[i]}`);

describe('Letterboxd export format', () => {
  for (const [file, header] of Object.entries(HEADERS)) {
    describe(file, () => {
      const f = read(file);

      it('has the exact header', () => {
        expect(f.text.split('\r\n')[0]).toBe(header);
      });

      it('is UTF-8 without a BOM and with CRLF line endings', () => {
        expect([...f.raw.subarray(0, 3)]).not.toEqual([0xef, 0xbb, 0xbf]);
        expect(f.text.endsWith('\r\n')).toBe(true);
        expect(f.text.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
      });

      it('has YYYY-MM-DD dates, four-digit years and boxd.it URIs', () => {
        for (const d of f.col('Date')) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        for (const y of f.col('Year')) expect(y).toMatch(/^\d{4}$/);
        for (const u of f.col('Letterboxd URI')) expect(u).toMatch(/^https:\/\/boxd\.it\/\w+$/);
      });
    });
  }

  it('ratings go from 0.5 to 5 in half points, and whole ones have no decimals', () => {
    const valid = ['0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5'];
    for (const r of read('ratings.csv').col('Rating')) expect(valid).toContain(r);
    for (const r of read('diary.csv').col('Rating')) expect(['', ...valid]).toContain(r);
  });

  it('Rewatch is "Yes" or empty', () => {
    for (const r of read('diary.csv').col('Rewatch')) expect(['', 'Yes']).toContain(r);
  });

  it('ratings and likes belong to watched films, with the same URI', () => {
    const watched = new Set(read('watched.csv').col('Letterboxd URI'));
    for (const u of read('ratings.csv').col('Letterboxd URI')) expect(watched.has(u)).toBe(true);
    for (const u of read('likes/films.csv').col('Letterboxd URI'))
      expect(watched.has(u)).toBe(true);
  });

  it('the diary uses entry URIs, so it is matched by name and year', () => {
    const watched = read('watched.csv');
    const diary = read('diary.csv');
    const watchedUris = new Set(watched.col('Letterboxd URI'));
    for (const u of diary.col('Letterboxd URI')) expect(watchedUris.has(u)).toBe(false);
    const watchedKeys = new Set(keys(watched));
    for (const k of keys(diary)) expect(watchedKeys.has(k)).toBe(true);
  });

  it('the watchlist has no watched films', () => {
    const watched = new Set(keys(read('watched.csv')));
    for (const k of keys(read('watchlist.csv'))) expect(watched.has(k)).toBe(false);
  });

  it('covers the edge cases seen in the real export', () => {
    const watched = read('watched.csv');
    const diary = read('diary.csv');
    const names = watched.col('Name');
    expect(names.some((n) => n.includes(','))).toBe(true);
    expect(names.some((n) => [...n].some((c) => c.charCodeAt(0) > 127))).toBe(true);
    expect(new Set(names).size).toBeLessThan(names.length);
    expect(watched.rows.length).toBeGreaterThan(read('ratings.csv').rows.length);
    expect(diary.col('Rewatch')).toContain('Yes');
    expect(diary.col('Rating')).toContain('');
  });

  // They did not show up in the real export, but CSV allows them and the parser has to cope.
  it('covers quotes in a title and commas in the tags', () => {
    expect(
      read('watched.csv')
        .col('Name')
        .some((n) => n.includes('"')),
    ).toBe(true);
    expect(
      read('diary.csv')
        .col('Tags')
        .some((t) => t.includes(',')),
    ).toBe(true);
  });
});
