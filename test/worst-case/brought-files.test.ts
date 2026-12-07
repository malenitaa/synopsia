import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { recognizeFiles } from '#adapters/brought-files/recognize.ts';
import { buildCode } from '#adapters/profile-code/profile-code.ts';
import { readBroughtFiles } from '../../src/composition.ts';
import { history } from '../fakes/histories.ts';

const enc = (s: string) => new TextEncoder().encode(s);
const file = (path: string, text: string) => ({ path, bytes: enc(text) });

describe('worst case · what the file field takes', () => {
  it('given nothing, a zero-byte file or one byte, when they are brought, then the answer is unknown-file', () => {
    for (const files of [
      [],
      [{ path: 'a', bytes: new Uint8Array() }],
      [{ path: 'a', bytes: new Uint8Array([0x50]) }],
    ]) {
      expect(recognizeFiles(files, { codes: true })).toEqual({
        kind: 'error',
        error: { kind: 'unknown-file' },
      });
    }
  });

  it('given a file that starts with PK but is not a zip, when it is read, then the error is unreadable-zip', () => {
    const r = readBroughtFiles([{ path: 'x.zip', bytes: enc('PK this is not a zip at all') }], {
      codes: false,
    });
    expect(r).toEqual({
      kind: 'history',
      source: 'letterboxd',
      result: { ok: false, error: { kind: 'unreadable-zip' } },
    });
  });

  it('given a code with a BOM on the side where codes are not taken, when it is brought, then it is unknown-file', () => {
    const code = buildCode(history([['A', 3]]), 'history');
    expect(recognizeFiles([file('c.txt', `﻿${code}`)], { codes: false })).toEqual({
      kind: 'error',
      error: { kind: 'unknown-file' },
    });
  });

  it('given a code and a zip at once, when they are brought, then it is several-exports', () => {
    const code = buildCode(history([['A', 3]]), 'history');
    const zip = zipSync({ 'watched.csv': enc('x') });
    const r = recognizeFiles([file('c.txt', code), { path: 'e.zip', bytes: zip }], { codes: true });
    expect(r).toEqual({ kind: 'error', error: { kind: 'several-exports' } });
  });

  it('given a 30 MB file with no line break that is not an export, when it is brought, then it is refused quickly', () => {
    // The file is made before the clock starts: the test times the recognition, not the setup.
    const bytes = new Uint8Array(30 * 1024 * 1024).fill(97);
    const t = Date.now();
    const r = recognizeFiles([{ path: 'video.bin', bytes }], { codes: true });
    expect(r.kind).toBe('error');
    expect(Date.now() - t).toBeLessThan(2000);
  });

  it('given the five Letterboxd CSVs picked one by one with CR-only line endings, when they are brought, then they are recognized', () => {
    const base = 'Date,Name,Year,Letterboxd URI\r';
    const files = [
      file('watched.csv', base),
      file('ratings.csv', 'Date,Name,Year,Letterboxd URI,Rating\r'),
      file('diary.csv', 'Date,Name,Year,Letterboxd URI,Rating,Rewatch\r'),
      file('watchlist.csv', base),
      file('films.csv', base),
    ];
    expect(recognizeFiles(files, { codes: false }).kind).toBe('letterboxd-files');
  });
});
