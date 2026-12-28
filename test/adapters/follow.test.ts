import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { OWN_SHOWTIMES_HOSTS, OWN_SHOWTIMES_URL } from '#adapters/cinemas/own-file.ts';
import { fetchFilmsPage } from '#adapters/letterboxd-public/http-profile.ts';
import { fetchSitedigo } from '#adapters/sitedigo/read.ts';
import { tmdbPosters } from '#adapters/tmdb/poster.ts';

type Answer = { status?: number; location?: string; type?: string; body?: string };

const open: Server[] = [];
afterEach(() => {
  for (const server of open.splice(0)) server.close();
});

/**
 * The real `fetch`, with every host answered by a local server, and the addresses it was asked
 * for. A redirect is a real one, so this sees who receives a request and not only what is read.
 */
async function internet(answers: Record<string, Answer>) {
  const asked: string[] = [];
  const server = createServer((request, response) => {
    const address = `https://${(request.url ?? '').slice(1)}`;
    asked.push(address);
    const {
      status = 200,
      location,
      type = 'text/html',
      body = '',
    } = answers[address] ?? {
      status: 404,
    };
    const { port } = server.address() as AddressInfo;
    response.writeHead(status, {
      'content-type': type,
      // A redirect `fetch` follows by itself has to come back to this server to be seen.
      ...(location === undefined
        ? {}
        : { location: location.replace('https://', `http://localhost:${port}/`) }),
    });
    response.end(body);
  });
  open.push(server);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const local = `http://localhost:${(server.address() as AddressInfo).port}/`;
  const send = (async (url: string, init?: RequestInit) => {
    const response = await fetch(url.replace('https://', local), init);
    const to = response.headers.get('location');
    if (to === null) return response;
    const headers = new Headers(response.headers);
    headers.set('location', to.replace(local, 'https://'));
    return new Response(null, { status: response.status, headers });
  }) as typeof fetch;
  return { asked, send };
}

const EVIL = 'https://evil.example/x';
const PROFILE = 'https://letterboxd.com/someone/films/';
const FILMS = '<li><div data-item-name="A (2001)"></div></li>';
const MOVIE = 'https://api.themoviedb.org/3/movie/1';
const PERSON = 'https://api.themoviedb.org/3/person/1';
const POSTER = 'https://image.tmdb.org/t/p/w342/a.jpg';

describe('a redirect of a service the server reads', () => {
  it('given Letterboxd sends to another host, when a page is read, then it is unreachable and that host is not asked', async () => {
    const { asked, send } = await internet({
      [PROFILE]: { status: 302, location: EVIL },
      [EVIL]: { body: FILMS },
    });
    expect(await fetchFilmsPage('someone', 1, send)).toEqual({ ok: false, error: 'unreachable' });
    expect(asked).toEqual([PROFILE]);
  });

  it('given Letterboxd sends to another page of its own, when a page is read, then it is read there', async () => {
    const { send } = await internet({
      [PROFILE]: { status: 301, location: 'https://letterboxd.com/renamed/films/' },
      'https://letterboxd.com/renamed/films/': { body: FILMS },
    });
    const r = await fetchFilmsPage('someone', 1, send);
    expect(r.ok && r.value.films.map((f) => f.title)).toEqual(['A']);
  });

  it('given Letterboxd sends in circles, when a page is read, then it gives up after a few', async () => {
    const { asked, send } = await internet({ [PROFILE]: { status: 302, location: PROFILE } });
    expect(await fetchFilmsPage('someone', 1, send)).toEqual({ ok: false, error: 'unreachable' });
    expect(asked.length).toBeLessThan(10);
  });

  it('given TMDB sends an image to another host, when a poster is asked, then there is none and that host is not asked', async () => {
    const { asked, send } = await internet({
      [MOVIE]: { type: 'application/json', body: '{"poster_path":"/a.jpg"}' },
      [POSTER]: { status: 302, location: EVIL },
      [EVIL]: { type: 'image/jpeg', body: 'planted' },
    });
    expect((await tmdbPosters('token', send).image('1')).ok).toBe(false);
    expect(asked).toEqual([MOVIE, POSTER]);
  });

  it('given the TMDB API sends to another host, when a film or a person is asked, then that host never gets the key', async () => {
    const { asked, send } = await internet({
      [MOVIE]: { status: 307, location: EVIL },
      [PERSON]: { status: 307, location: EVIL },
      [EVIL]: { type: 'application/json', body: '{"overview":"planted","profile_path":"/a.jpg"}' },
    });
    const tmdb = tmdbPosters('token', send);
    expect(await tmdb.synopsis('1')).toBeNull();
    expect((await tmdb.photo('1')).ok).toBe(false);
    expect(asked).toEqual([MOVIE, PERSON]);
  });

  it('given the showtimes source sends to another host, when it is read, then there are none and that host is not asked', async () => {
    const { asked, send } = await internet({
      [OWN_SHOWTIMES_URL]: { status: 302, location: EVIL },
      [EVIL]: { type: 'application/json', body: '{"planted":true}' },
    });
    expect(await fetchSitedigo(send, OWN_SHOWTIMES_URL, OWN_SHOWTIMES_HOSTS)).toBeNull();
    expect(asked).toEqual([OWN_SHOWTIMES_URL]);
  });

  it('given GitHub serves our showtimes file from its host for release files, when it is read, then it is', async () => {
    const asset = 'https://release-assets.githubusercontent.com/file?signature=1';
    const { send } = await internet({
      [OWN_SHOWTIMES_URL]: { status: 302, location: asset },
      [asset]: { type: 'application/octet-stream', body: '{"ours":true}' },
    });
    expect(await fetchSitedigo(send, OWN_SHOWTIMES_URL, OWN_SHOWTIMES_HOSTS)).toEqual({
      ours: true,
    });
  });
});
