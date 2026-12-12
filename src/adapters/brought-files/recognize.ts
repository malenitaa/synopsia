// Tells what a person brought to the file field by its content, not by its name or extension:
// the Letterboxd zip, its unzipped folder or some of its files, the ratings CSV of IMDb, or a
// profile code. The files never leave the device.
import type { ImportError } from '#domain/history.ts';
import { parseCsv } from '../csv.ts';
import { EXPORT_FILES, type ExportFiles } from '../letterboxd-export/read-export.ts';

/** A file as it was brought: its path inside a folder, or only its name when it came alone. */
export interface BroughtFile {
  path: string;
  bytes: Uint8Array;
}

export type Recognized =
  | { kind: 'letterboxd-zip'; bytes: Uint8Array }
  | { kind: 'letterboxd-files'; files: ExportFiles }
  | { kind: 'imdb'; bytes: Uint8Array }
  | { kind: 'code'; text: string }
  | { kind: 'error'; error: ImportError };

const IMDB_COLUMNS = ['Const', 'Your Rating', 'Title Type'];
const LETTERBOXD_COLUMNS = ['Name', 'Year', 'Letterboxd URI'];
const CODE = /^(?:synopsia|afinidad)\d+\./;

const SNIFF_BYTES = 64 * 1024;

type Kind = 'zip' | 'imdb' | 'letterboxd-csv' | 'code' | 'unknown';

function kindOf(bytes: Uint8Array, codes: boolean): Kind {
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return 'zip';
  // What a file is shows in its first line, so only its head is decoded: a large file that is
  // not an export is told apart without reading all of it.
  const text = new TextDecoder().decode(bytes.subarray(0, SNIFF_BYTES));
  if (CODE.test(text.replace(/^﻿/, '').trimStart())) return codes ? 'code' : 'unknown';
  const header = parseCsv(text.slice(0, text.indexOf('\n') + 1 || undefined))?.[0] ?? [];
  if (IMDB_COLUMNS.every((c) => header.includes(c))) return 'imdb';
  if (LETTERBOXD_COLUMNS.every((c) => header.includes(c))) return 'letterboxd-csv';
  return 'unknown';
}

const error = (e: ImportError): Recognized => ({ kind: 'error', error: e });

export function recognizeFiles(
  files: readonly BroughtFile[],
  { codes }: { codes: boolean },
): Recognized {
  // A folder keeps the paths, so the reader finds the root of the export and leaves out the
  // copies in deleted/ and orphaned/.
  if (files.some((f) => f.path.includes('/'))) {
    return { kind: 'letterboxd-files', files: new Map(files.map((f) => [f.path, f.bytes])) };
  }

  const kinds = files.map((f) => ({ ...f, kind: kindOf(f.bytes, codes) }));
  const loose = kinds.filter((f) => f.kind === 'letterboxd-csv');
  const exports = kinds.filter((f) => f.kind === 'zip' || f.kind === 'imdb' || f.kind === 'code');

  if (loose.length > 0 && exports.length === 0) {
    // Files picked one by one come without their folder: likes/films.csv arrives, if at all, as
    // films.csv. An incomplete set is never read as the whole export. Other files of the export,
    // such as profile.csv, are left out.
    const byPath = new Map(
      loose.map((f) => [f.path === 'films.csv' ? 'likes/films.csv' : f.path, f.bytes]),
    );
    const missing = EXPORT_FILES.filter((p) => !byPath.has(p));
    if (missing.length > 0) return error({ kind: 'missing-files', files: missing });
    return { kind: 'letterboxd-files', files: byPath };
  }

  if (exports.length + Math.min(loose.length, 1) > 1) return error({ kind: 'several-exports' });
  const [only] = exports;
  if (!only || kinds.some((f) => f.kind === 'unknown')) return error({ kind: 'unknown-file' });
  if (only.kind === 'zip') return { kind: 'letterboxd-zip', bytes: only.bytes };
  if (only.kind === 'imdb') return { kind: 'imdb', bytes: only.bytes };
  return { kind: 'code', text: new TextDecoder().decode(only.bytes) };
}
