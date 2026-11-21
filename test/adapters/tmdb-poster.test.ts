import { describe, expect, it } from 'vitest';
import { tmdbPosters } from '#adapters/tmdb/poster.ts';

const IMAGE = new Uint8Array([0xff, 0xd8, 0xff]);

/** A fake TMDB: the details of film 120 have a poster, the others none. */
function fakeTmdb(calls: { url: string; auth: string | null }[]) {
  return (async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, auth: new Headers(init?.headers).get('authorization') });
    if (url === 'https://api.themoviedb.org/3/movie/120') {
      return Response.json({ poster_path: '/abc.jpg', overview: 'A man remembers Mars.' });
    }
    if (url === 'https://api.themoviedb.org/3/movie/121')
      return Response.json({ poster_path: null });
    if (url === 'https://api.themoviedb.org/3/person/525') {
      return Response.json({ profile_path: '/nolan.jpg' });
    }
    if (url === 'https://image.tmdb.org/t/p/w185/nolan.jpg') {
      return new Response(IMAGE, { headers: { 'content-type': 'image/jpeg' } });
    }
    if (url === 'https://image.tmdb.org/t/p/w342/abc.jpg') {
      return new Response(IMAGE, { headers: { 'content-type': 'image/jpeg' } });
    }
    return new Response('', { status: 404 });
  }) as typeof fetch;
}

describe('posters from TMDB', () => {
  it('finds the poster of a film by its TMDB id and brings its image, with the key only to the API', async () => {
    const calls: { url: string; auth: string | null }[] = [];
    const poster = await tmdbPosters('secret', fakeTmdb(calls)).image('120');
    expect(poster).toEqual({ ok: true, value: { bytes: IMAGE, type: 'image/jpeg' } });
    expect(calls).toEqual([
      { url: 'https://api.themoviedb.org/3/movie/120', auth: 'Bearer secret' },
      { url: 'https://image.tmdb.org/t/p/w342/abc.jpg', auth: null },
    ]);
  });

  it('asks the API once per film, however many times its poster is asked for', async () => {
    const calls: { url: string; auth: string | null }[] = [];
    const posters = tmdbPosters('secret', fakeTmdb(calls));
    await posters.image('120');
    await posters.image('120');
    expect(calls.filter((c) => c.url.includes('api.themoviedb.org'))).toHaveLength(1);
  });

  it('has no poster without a key, for a film without one, or when TMDB fails', async () => {
    const calls: { url: string; auth: string | null }[] = [];
    expect(await tmdbPosters(undefined, fakeTmdb(calls)).image('120')).toEqual({
      ok: false,
      error: { kind: 'no-poster' },
    });
    expect(calls).toEqual([]);
    expect(await tmdbPosters('secret', fakeTmdb(calls)).image('121')).toMatchObject({ ok: false });
    expect(await tmdbPosters('secret', fakeTmdb(calls)).image('999')).toMatchObject({ ok: false });
    expect(await tmdbPosters('secret', fakeTmdb(calls)).image('../x')).toMatchObject({ ok: false });
    const broken = (async () => {
      throw new Error('offline');
    }) as typeof fetch;
    expect(await tmdbPosters('secret', broken).image('120')).toMatchObject({ ok: false });
  });

  it('gives the synopsis of a film from the same answer as its poster, asking the API once', async () => {
    const calls: { url: string; auth: string | null }[] = [];
    const films = tmdbPosters('secret', fakeTmdb(calls));
    expect(await films.synopsis('120')).toBe('A man remembers Mars.');
    await films.image('120');
    expect(calls.filter((c) => c.url.includes('api.themoviedb.org'))).toHaveLength(1);
    expect(await films.synopsis('121')).toBeNull();
    expect(await tmdbPosters(undefined, fakeTmdb(calls)).synopsis('120')).toBeNull();
  });

  it('finds the photo of a person by their TMDB id, asking the API once per person', async () => {
    const calls: { url: string; auth: string | null }[] = [];
    const tmdb = tmdbPosters('secret', fakeTmdb(calls));
    expect(await tmdb.photo('525')).toEqual({
      ok: true,
      value: { bytes: IMAGE, type: 'image/jpeg' },
    });
    await tmdb.photo('525');
    expect(calls.filter((c) => c.url.includes('/person/'))).toEqual([
      { url: 'https://api.themoviedb.org/3/person/525', auth: 'Bearer secret' },
    ]);
    expect(await tmdb.photo('404')).toMatchObject({ ok: false });
    expect(await tmdb.photo('../x')).toMatchObject({ ok: false });
    expect(await tmdbPosters(undefined, fakeTmdb(calls)).photo('525')).toMatchObject({ ok: false });
  });
});
