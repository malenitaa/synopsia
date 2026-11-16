import { zipSync } from 'fflate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { filesFromZip, readLetterboxdExport } from '#adapters/letterboxd-export/read-export.ts';
import { fixtureFiles } from '../fakes/fixture-export.ts';

const fixtureZip = (prefix = '') => zipSync(Object.fromEntries(fixtureFiles(prefix)));

function readZip(zip: Uint8Array) {
  const files = filesFromZip(zip);
  if (!files.ok) throw new Error(`could not open the zip: ${files.error.kind}`);
  const history = readLetterboxdExport(files.value);
  if (!history.ok) throw new Error(`could not read the export: ${history.error.kind}`);
  return history.value;
}

const find = (h: ReturnType<typeof readZip>, title: string, year: number) =>
  h.watched.find((w) => w.title === title && w.year === year);

afterEach(() => vi.restoreAllMocks());

describe('AC-01 · Letterboxd export', () => {
  it('given a Letterboxd export zip, when it is read, then ratings, watched films, likes, rewatches and watchlist come out', () => {
    const h = readZip(fixtureZip());

    expect(h.source).toBe('letterboxd');
    expect(h.scale).toEqual({ min: 0.5, max: 5, step: 0.5 });
    expect(h.watched).toHaveLength(8);
    expect(h.watched.filter((w) => w.rating !== null)).toHaveLength(6);
    expect(h.watched.filter((w) => w.liked)).toHaveLength(3);
    expect(h.watchlist.map((f) => f.title)).toEqual([
      'Mañana será otro año',
      'Ruta 40, ida y vuelta',
      'Los otros de enfrente',
    ]);

    expect(find(h, 'El faro del sur', 2019)).toEqual({
      title: 'El faro del sur',
      year: 2019,
      rating: 4.5,
      liked: true,
      rewatches: 1,
    });
    expect(find(h, 'Niebla, otra vez', 2021)?.rating).toBe(3);
    expect(find(h, 'Un "buen" día', 2008)?.rating).toBe(0.5);
    expect(find(h, 'Suspiro', 1977)?.rating).toBe(2.5);
    expect(find(h, 'Suspiro', 2018)?.rating).toBe(4);
    expect(find(h, 'Café con lluvia', 2015)).toMatchObject({ rating: null, liked: true });
    expect(find(h, 'La última función', 2024)).toMatchObject({ rating: null, liked: false });
  });

  it('given the export inside a folder of the zip, when it is read, then the same comes out', () => {
    expect(readZip(fixtureZip('letterboxd-someone-2026-01-01-00-00-utc/'))).toEqual(
      readZip(fixtureZip()),
    );
  });

  it('given the already unzipped folder, when it is read, then it uses the top diary and not the one in deleted/', () => {
    const files = fixtureFiles('folder/');
    files.set(
      'folder/deleted/diary.csv',
      new TextEncoder().encode(
        'Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date\r\n2025-01-01,El faro del sur,2019,https://boxd.it/zZ9z,1,Yes,,2025-01-01\r\n',
      ),
    );
    const h = readLetterboxdExport(files);
    expect(h.ok && find(h.value, 'El faro del sur', 2019)?.rewatches).toBe(1);
  });

  it('given an export zip, when it is read, then no network request carries the content of the file', () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    readZip(fixtureZip());
    expect(fetch).not.toHaveBeenCalled();
  });
});
