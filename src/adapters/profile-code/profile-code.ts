// The profile code is a text one person hands to another. It never goes through the server.
// Format: "synopsia" + version + "." + base64url of a compact JSON compressed with deflate.
// The site was first called "afinidad": a code with that prefix is the same code and still opens.
import { deflateSync, Inflate } from 'fflate';
import type { Film, History, Result, Scale, WatchedFilm } from '#domain/history.ts';
import {
  type CodeError,
  type CodeLevel,
  type SharedProfile,
  trimToLevel,
} from '#domain/shared-profile.ts';

const VERSION = 1;
const PREFIX = /^(?:synopsia|afinidad)(\d+)\.(.*)$/s;

// A code comes from another person: it gets limits before it is trusted.
const MAX_CHARACTERS = 2_000_000;
const MAX_INFLATED_BYTES = 5_000_000;
const MAX_FILMS = 50_000;
const MAX_TITLE = 300;
const MAX_REWATCHES = 1000;

export function buildCode(history: History, level: CodeLevel): string {
  const h = trimToLevel(history, level);
  const { min, max, step } = h.scale;
  const compact = {
    v: VERSION,
    o: h.source,
    e: [min, max, step],
    w: h.watchlist.map((f) => [f.title, f.year]),
    // Without the "h" key the code is watchlist only.
    ...(level === 'history' && {
      h: h.watched.map((w) => [w.title, w.year, w.rating, w.liked ? 1 : 0, w.rewatches]),
    }),
  };
  return pack(JSON.stringify(compact));
}

/** Compresses and encodes a text with the prefix of the current version. */
export function pack(text: string): string {
  const bytes = deflateSync(new TextEncoder().encode(text), { level: 9 });
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  const base64url = btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  return `synopsia${VERSION}.${base64url}`;
}

export function openCode(text: string): Result<SharedProfile, CodeError> {
  const unreadable = { ok: false, error: { kind: 'unreadable-code' } } as const;
  if (text.length > MAX_CHARACTERS) return unreadable;
  const parts = PREFIX.exec(text.replace(/\s+/g, ''));
  if (!parts) return unreadable;
  const version = Number(parts[1]);
  if (version !== VERSION) return { ok: false, error: { kind: 'unknown-version', version } };

  const json = unpack(parts[2] ?? '');
  if (json === null) return unreadable;

  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { ok: false, error: { kind: 'invalid-code' } };
  }
  const profile = validate(data);
  return profile ? { ok: true, value: profile } : { ok: false, error: { kind: 'invalid-code' } };
}

function unpack(base64url: string): string | null {
  if (base64url === '' || !/^[A-Za-z0-9_-]+$/.test(base64url)) return null;
  try {
    const binary = atob(base64url.replaceAll('-', '+').replaceAll('_', '/'));
    const compressed = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    // It inflates in chunks to stop in time a code built to exhaust memory.
    const chunks: Uint8Array[] = [];
    let total = 0;
    const inflater = new Inflate((chunk) => {
      total += chunk.length;
      if (total > MAX_INFLATED_BYTES) throw new Error('too large');
      chunks.push(chunk);
    });
    for (let i = 0; i < compressed.length; i += 0x10000) {
      const end = i + 0x10000;
      inflater.push(compressed.subarray(i, end), end >= compressed.length);
    }
    if (total === 0) return null;
    const bytes = new Uint8Array(total);
    let from = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, from);
      from += chunk.length;
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isNumber = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isInteger = (x: unknown): x is number => isNumber(x) && Number.isInteger(x);

function validate(data: unknown): SharedProfile | null {
  if (!isObject(data) || data.v !== VERSION) return null;
  if (data.o !== 'letterboxd' && data.o !== 'imdb') return null;

  const e = data.e;
  if (!Array.isArray(e) || e.length !== 3 || !e.every(isNumber)) return null;
  const [min, max, step] = e as [number, number, number];
  if (min >= max || step <= 0) return null;
  const scale: Scale = { min, max, step };

  const watchlist = list(data.w, (row) => (row.length === 2 ? film(row) : null));
  if (!watchlist) return null;

  const level: CodeLevel = 'h' in data ? 'history' : 'watchlist';
  const watched =
    level === 'watchlist'
      ? []
      : list(data.h, (row) => (row.length === 5 ? watchedFilm(row, scale) : null));
  if (!watched) return null;

  return { level, history: { source: data.o, scale, watched, watchlist } };
}

function list<T>(x: unknown, read: (row: unknown[]) => T | null): T[] | null {
  if (!Array.isArray(x) || x.length > MAX_FILMS) return null;
  const out: T[] = [];
  for (const row of x) {
    const item = Array.isArray(row) ? read(row) : null;
    if (item === null) return null;
    out.push(item);
  }
  return out;
}

function film(row: unknown[]): Film | null {
  const [title, year] = row;
  if (typeof title !== 'string' || title.length > MAX_TITLE) return null;
  if (year !== null && !(isInteger(year) && year >= 1000 && year <= 9999)) return null;
  return { title, year };
}

function watchedFilm(row: unknown[], scale: Scale): WatchedFilm | null {
  const base = film(row);
  const [, , rating, liked, rewatches] = row;
  if (!base) return null;
  if (rating !== null && !(isNumber(rating) && rating >= scale.min && rating <= scale.max)) {
    return null;
  }
  if (liked !== 0 && liked !== 1) return null;
  if (!isInteger(rewatches) || rewatches < 0 || rewatches > MAX_REWATCHES) return null;
  return { ...base, rating, liked: liked === 1, rewatches };
}
