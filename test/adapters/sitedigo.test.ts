import { describe, expect, it } from 'vitest';
import { billboardFrom, dayInBuenosAires } from '#adapters/sitedigo/billboard.ts';
import { fetchSitedigo, MAX_BYTES } from '#adapters/sitedigo/read.ts';
import { buildIndex } from '#domain/film-recognition.ts';
import { catalogFilm } from '../fakes/catalog.ts';

const row = (extra: Record<string, unknown> = {}) => ({
  cine: 'Sala Uno',
  fecha: '2026-12-07',
  hora: '20:00',
  title_es: 'Una película',
  title_en: 'A Film',
  original_title: 'Une film',
  year: 2026,
  ...extra,
});
const source = (screenings: unknown[], fuentes: unknown = {}) => ({
  updated: '2026-12-07T10:00:00',
  fuentes,
  screenings,
});

describe('reading Sitedigo', () => {
  it('says who it is, asks once, and gives up on a refusal instead of retrying', async () => {
    const asked: RequestInit[] = [];
    const answer = await fetchSitedigo(async (_url, init) => {
      asked.push(init ?? {});
      return new Response('', { status: 429 });
    });
    expect(answer).toBeNull();
    expect(asked).toHaveLength(1);
    expect(new Headers(asked[0]?.headers).get('user-agent')).toMatch(
      /^synopsia \(\+https:\/\/synopsia\.vercel\.app\)/,
    );
    expect(asked[0]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('refuses an answer heavier than it would ever be', async () => {
    const big = JSON.stringify({ screenings: [], pad: 'x'.repeat(MAX_BYTES) });
    const answer = await fetchSitedigo(
      async () => new Response(big, { headers: { 'content-type': 'application/json' } }),
    );
    expect(answer).toBeNull();
  });
});

describe('the billboard from Sitedigo', () => {
  const index = buildIndex([
    catalogFilm('Q1', 'Une film', 2026),
    catalogFilm('Q2', 'Twice', 2020),
    catalogFilm('Q3', 'Twice', 2020),
  ]);

  it('keeps the seven days from today, one screening once, in order of day and time', () => {
    const bill = billboardFrom(
      source([
        row({ fecha: '2026-12-08', hora: '18:00' }),
        row({ hora: '22:00' }),
        row({ hora: '22:00' }),
        row({ fecha: '2026-12-06' }),
        row({ fecha: '2026-12-13', hora: '10:00' }),
        row({ fecha: '2026-12-14' }),
      ]),
      index,
      '2026-12-07',
    );
    expect(bill?.films).toHaveLength(1);
    expect(bill?.films[0]?.screenings.map((s) => `${s.day} ${s.time}`)).toEqual([
      '2026-12-07 22:00',
      '2026-12-08 18:00',
      '2026-12-13 10:00',
    ]);
  });

  it('recognizes a film by any of its titles, and sets aside a title the catalog has twice', () => {
    const bill = billboardFrom(
      source([
        row(),
        row({ title_es: 'Dos veces', title_en: 'Twice', original_title: 'Twice', year: 2020 }),
      ]),
      index,
      '2026-12-07',
    );
    expect(bill?.films.map((f) => [f.title, f.catalog?.id ?? null])).toEqual([
      ['A Film', 'Q1'],
      ['Twice', null],
    ]);
  });

  it('shows a film once when the source names it in two ways, with the screenings of both', () => {
    const capitals = { title_es: 'UNE FILM', title_en: 'UNE FILM', original_title: '', year: null };
    const bill = billboardFrom(
      source([row({ ...capitals, hora: '22:00' }), row(), row({ ...capitals, hora: '20:00' })]),
      index,
      '2026-12-07',
    );
    expect(bill?.films.map((f) => [f.title, f.year, f.catalog?.id])).toEqual([
      ['A Film', 2026, 'Q1'],
    ]);
    expect(bill?.films[0]?.screenings.map((x) => x.time)).toEqual(['20:00', '22:00']);
  });

  it('keeps the Spanish title next to the English one, when it is another', () => {
    const bill = billboardFrom(
      source([row(), row({ title_es: 'Same', title_en: 'Same', original_title: 'Same' })]),
      index,
      '2026-12-07',
    );
    expect(bill?.films.map((f) => [f.title, f.spanishTitle])).toEqual([
      ['A Film', 'Una película'],
      ['Same', undefined],
    ]);
  });

  it('still answers the showtimes when the catalog is down, without films recognized', () => {
    const bill = billboardFrom(source([row()]), null, '2026-12-07');
    expect(bill?.films.map((f) => [f.title, f.catalog])).toEqual([['A Film', null]]);
  });

  it('drops an odd row and keeps the rest', () => {
    const bill = billboardFrom(
      source([
        row(),
        row({ hora: '8pm' }),
        row({ fecha: 'tomorrow' }),
        row({ cine: '' }),
        row({ title_en: '', original_title: '', title_es: '' }),
        row({ title_en: 'x'.repeat(1000) }),
        row({ year: 'soon', hora: '21:00' }),
        null,
        'text',
      ]),
      index,
      '2026-12-07',
    );
    expect(bill?.films.map((f) => [f.title, f.year, f.screenings.length])).toEqual([
      ['A Film', 2026, 2],
    ]);
  });

  it('names the cinemas the source could not read this time', () => {
    const bill = billboardFrom(
      source([row()], {
        'Sala Uno': { publicadas: 1 },
        'Cine Caído': { publicadas: 0, fuente_caida: 'HTTP 403' },
      }),
      index,
      '2026-12-07',
    );
    expect(bill?.missing).toEqual(['Cine Caído']);
  });

  it('says where each cinema with a screening is', () => {
    const bill = billboardFrom(source([row()]), index, '2026-12-07');
    expect(bill?.cinemas).toEqual({ 'Sala Uno': { city: 'Buenos Aires', zone: null, area: null } });
  });

  it('is null for something that is not a billboard', () => {
    for (const odd of [null, 'text', {}, { screenings: 'none' }, { screenings: [], updated: 7 }])
      expect(billboardFrom(odd, index, '2026-12-07')).toBeNull();
  });

  it('counts the days in Buenos Aires time', () => {
    expect(dayInBuenosAires(new Date('2026-12-08T02:00:00Z'))).toBe('2026-12-07');
    expect(dayInBuenosAires(new Date('2026-12-08T03:00:00Z'))).toBe('2026-12-08');
  });
});
