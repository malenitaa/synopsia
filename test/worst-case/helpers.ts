import type { ExportFiles } from '#adapters/letterboxd-export/read-export.ts';

const enc = new TextEncoder();

/** An export folder from path → CSV text, all synthetic. */
export function exportFrom(files: Record<string, string>): ExportFiles {
  return new Map(Object.entries(files).map(([path, text]) => [path, enc.encode(text)]));
}

/** A CSV cell quoted the way Letterboxd writes it. */
export const q = (s: string) => `"${s.replaceAll('"', '""')}"`;

export const WATCHED_HEADER = 'Date,Name,Year,Letterboxd URI';
