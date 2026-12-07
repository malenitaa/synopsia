import { describe, expect, it } from 'vitest';
import { readImdbRatings } from '#adapters/imdb-export/read-ratings.ts';

const enc = (s: string) => new TextEncoder().encode(s);
const HEADER = 'Const,Your Rating,Date Rated,Title,URL,Title Type,IMDb Rating,Runtime (mins),Year';
const row = (id: string, rating: string, title: string, type: string, year: string) =>
  `${id},${rating},2024-01-01,${title},https://x/${id},${type},7.0,100,${year}`;

describe('worst case · IMDb ratings export', () => {
  it('given a series with a year range, an invalid rating and a repeated id, when the file is read, then series are skipped and the repeated film counts once', () => {
    const csv = [
      HEADER,
      row('tt0000001', '8', 'A Film', 'Movie', '2001'),
      row('tt0000002', '0', 'A Show', 'TV Series', '2008–2013'),
      row('tt0000001', '9', 'A Film', 'Movie', '2001'),
    ].join('\r\n');
    const r = readImdbRatings(enc(`﻿${csv}`));
    expect(r.ok && r.value.watched).toHaveLength(1);
  });

  it('given a film with an empty year and an emoji title, when the file is read, then the year is null and the title is intact', () => {
    const r = readImdbRatings(
      enc([HEADER, row('tt0000003', '10', '"🎬, RTL مرحبا"', 'Movie', '')].join('\n')),
    );
    expect(r.ok && r.value.watched[0]).toMatchObject({
      title: '🎬, RTL مرحبا',
      year: null,
      rating: 10,
    });
  });

  it('given a file with 10,000 ratings, when it is read, then all come out', () => {
    const rows = Array.from({ length: 10_000 }, (_, i) =>
      row(`tt${String(i + 1).padStart(7, '0')}`, String((i % 10) + 1), `F${i}`, 'Movie', '2000'),
    );
    const r = readImdbRatings(enc([HEADER, ...rows].join('\n')));
    expect(r.ok && r.value.watched.length).toBe(10_000);
  });

  it('given one row with a decimal rating among valid ones, when it is read, then the error says which row and column', () => {
    const csv = [
      HEADER,
      row('tt0000001', '8', 'A', 'Movie', '2001'),
      row('tt0000002', '7.5', 'B', 'Movie', '2002'),
    ].join('\n');
    const r = readImdbRatings(enc(csv));
    expect(r).toEqual({
      ok: false,
      error: {
        kind: 'invalid-value',
        file: 'the IMDb ratings file',
        column: 'Your Rating',
        row: 3,
      },
    });
  });

  it('given a "Short" or "TV Special" or "Video" title type, when the file is read, then they are kept as films', () => {
    const csv = [
      HEADER,
      row('tt0000001', '8', 'S', 'Short', '2001'),
      row('tt0000002', '8', 'V', 'Video', '2002'),
      row('tt0000003', '8', 'TV', 'TV Movie', '2003'),
    ].join('\n');
    const r = readImdbRatings(enc(csv));
    expect(r.ok && r.value.watched).toHaveLength(3);
  });
});
