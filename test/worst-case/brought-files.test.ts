import { zipSync } from 'fflate';
import { describe, expect, it, vi } from 'vitest';
import { recognizeFiles } from '#adapters/brought-files/recognize.ts';
import { buildCode } from '#adapters/profile-code/profile-code.ts';
import { chosenFiles, type DroppedEntry, droppedFiles } from '#ui/brought-files.ts';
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

// A file as the browser hands it, with a spy on the read so a test can tell whether it was read.
function fakeFile(name: string, size: number, relativePath = '') {
  const arrayBuffer = vi.fn(async () => new ArrayBuffer(0));
  return { name, size, webkitRelativePath: relativePath, arrayBuffer } as unknown as File & {
    arrayBuffer: typeof arrayBuffer;
  };
}

describe('worst case · what the file field reads', () => {
  it('given a chosen folder with other files next to the export, when it is read, then only the files of the export are read', async () => {
    const watched = fakeFile('watched.csv', 100, 'Downloads/letterboxd/watched.csv');
    const video = fakeFile('holiday.mp4', 4 * 1024 ** 3, 'Downloads/holiday.mp4');
    const profile = fakeFile('profile.csv', 100, 'Downloads/letterboxd/profile.csv');
    await chosenFiles([watched, video, profile]);
    expect(watched.arrayBuffer).toHaveBeenCalled();
    expect(video.arrayBuffer).not.toHaveBeenCalled();
    expect(profile.arrayBuffer).not.toHaveBeenCalled();
  });

  it('given a dropped folder with other files next to the export, when it is read, then only the files of the export are opened', async () => {
    const opened: string[] = [];
    const leaf = (fullPath: string): DroppedEntry => ({
      isDirectory: false,
      fullPath,
      file: (ok) => {
        opened.push(fullPath);
        ok(fakeFile(fullPath.split('/').pop() ?? '', 100));
      },
    });
    const children = [leaf('/Downloads/watched.csv'), leaf('/Downloads/holiday.mp4')];
    const folder: DroppedEntry = {
      isDirectory: true,
      fullPath: '/Downloads',
      createReader: () => {
        let given = false;
        return {
          readEntries: (ok) => {
            ok(given ? [] : children);
            given = true;
          },
        };
      },
    };
    await droppedFiles([folder]);
    expect(opened).toEqual(['/Downloads/watched.csv']);
  });

  it('given a single file larger than any export, when it is chosen, then it is not read and the answer is unknown-file', async () => {
    const huge = fakeFile('ratings.csv', 4 * 1024 ** 3);
    const brought = await chosenFiles([huge]);
    expect(huge.arrayBuffer).not.toHaveBeenCalled();
    const r = readBroughtFiles(brought, { codes: false });
    expect(r.kind === 'history' && r.result).toEqual({
      ok: false,
      error: { kind: 'unknown-file' },
    });
  });

  it('given a chosen folder with nothing of the export in it, when it is read, then none of its files is read and it is not an export', async () => {
    const video = fakeFile('holiday.mp4', 4 * 1024 ** 3, 'Downloads/holiday.mp4');
    const brought = await chosenFiles([video]);
    expect(video.arrayBuffer).not.toHaveBeenCalled();
    const r = readBroughtFiles(brought, { codes: false });
    expect(r.kind === 'history' && r.result).toEqual({
      ok: false,
      error: { kind: 'not-an-export' },
    });
  });
});
