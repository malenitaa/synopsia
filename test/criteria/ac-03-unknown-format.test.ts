import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { filesFromZip, readLetterboxdExport } from '#adapters/letterboxd-export/read-export.ts';
import { en } from '#ui/i18n/en.ts';
import { importErrorMessage } from '#ui/messages.ts';

const bytes = (s: string) => new TextEncoder().encode(s);
const WATCHED =
  'Date,Name,Year,Letterboxd URI\r\n2025-01-02,Made-up film,2019,https://boxd.it/1fA1\r\n';

function read(files: Record<string, string>) {
  return readLetterboxdExport(new Map(Object.entries(files).map(([k, v]) => [k, bytes(v)])));
}

describe('AC-03 · unknown format', () => {
  it('given a file with columns that are not recognized, when it is read, then the error says what is missing and how to export properly', () => {
    const r = read({
      'watched.csv': WATCHED,
      'ratings.csv': 'Date,Name,Year,Letterboxd URI,Stars\r\n',
    });
    expect(r).toEqual({
      ok: false,
      error: { kind: 'missing-columns', file: 'ratings.csv', missing: ['Rating'] },
    });
    if (r.ok) return;
    const message = importErrorMessage(en, r.error);
    expect(message).toContain('ratings.csv');
    expect(message).toContain('Rating');
    expect(message).toContain('Export your data');
  });

  it('given a zip without watched.csv, when it is read, then the error says it is not a Letterboxd export', () => {
    const zip = filesFromZip(zipSync({ 'notes.csv': bytes('a,b\r\n1,2\r\n') }));
    expect(zip.ok).toBe(true);
    if (!zip.ok) return;
    const r = readLetterboxdExport(zip.value);
    expect(r).toEqual({ ok: false, error: { kind: 'not-an-export' } });
    if (!r.ok) expect(importErrorMessage(en, r.error)).toContain('Export your data');
  });

  it('given a file that is not a zip, when it is opened, then the error says so', () => {
    const r = filesFromZip(bytes('this is not a zip'));
    expect(r).toEqual({ ok: false, error: { kind: 'unreadable-zip' } });
    if (!r.ok) expect(importErrorMessage(en, r.error)).toContain('zip');
  });

  it('given a rating outside the scale, when it is read, then the error says file, column and row', () => {
    const r = read({
      'watched.csv': WATCHED,
      'ratings.csv':
        'Date,Name,Year,Letterboxd URI,Rating\r\n2025-01-02,Made-up film,2019,https://boxd.it/1fA1,7\r\n',
    });
    expect(r).toEqual({
      ok: false,
      error: { kind: 'invalid-value', file: 'ratings.csv', column: 'Rating', row: 2 },
    });
  });

  it('given a file that cannot be read, when the error is recorded, then the event does not carry the content of the file', () => {
    const secrets = ['SECRET-TITLE', 'SECRET-COLUMN', 'https://boxd.it/secret', '1999'];
    const cases = [
      read({ 'watched.csv': `${secrets[1]},Name\r\n${secrets[0]},x\r\n` }),
      read({
        'watched.csv': `Date,Name,Year,Letterboxd URI\r\n2025-01-02,${secrets[0]},abcd,${secrets[2]}\r\n`,
      }),
      read({ 'other.csv': `${secrets[0]},${secrets[3]}\r\n` }),
    ];
    for (const r of cases) {
      expect(r.ok).toBe(false);
      if (r.ok) continue;
      const event = JSON.stringify(r.error) + importErrorMessage(en, r.error);
      for (const s of secrets) expect(event).not.toContain(s);
    }
  });
});

it('rejects the whole history when a quoted field consumes the remaining rows', () => {
  const rows = Array.from({ length: 100 }, (_, i) => `2024-01-01,Film ${i},2000,u${i}`);
  rows[2] = '2024-01-01,"Unfinished,2014,u2';
  const result = read({ 'watched.csv': `Date,Name,Year,Letterboxd URI\n${rows.join('\n')}\n` });
  expect(result).toEqual({ ok: false, error: { kind: 'unreadable-file', file: 'watched.csv' } });
  if (result.ok) return;
  const message = importErrorMessage(en, result.error);
  expect(message).toContain('watched.csv');
  expect(message).not.toContain('Unfinished');
});

it('keeps escaped quotes and newlines inside a closed field', () => {
  const result = read({ 'watched.csv': `${WATCHED}2024-01-01,"A ""long""\ntitle",2000,u2` });
  expect(result.ok && result.value.watched.length).toBe(2);
});
