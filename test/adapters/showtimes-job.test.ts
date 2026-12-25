import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dayInBuenosAires, daysAfter } from '#adapters/sitedigo/billboard.ts';
import { catalogFilm } from '../fakes/catalog.ts';

// Runs the job itself, in a folder of its own, with synthetic answers in place of the cinemas:
// a request to any other address fails. The catalog is one film: loading the real one here, once
// per run, takes the processor from the tests that run at the same time. The workflow publishes
// only when the job exits with 0.
async function runJob(answers: Record<string, unknown>) {
  const folder = mkdtempSync(join(tmpdir(), 'showtimes-job-'));
  mkdirSync(join(folder, 'catalog'));
  writeFileSync(
    join(folder, 'catalog/films.json.gz'),
    JSON.stringify([catalogFilm('Q1', 'Deep Sea', 2026)]),
  );
  writeFileSync(join(folder, 'catalog/spanish-titles.json.gz'), '{}');
  const fakeFetch = `const answers = ${JSON.stringify(answers)};
    globalThis.fetch = async (url) => {
      const path = Object.keys(answers).find((p) => String(url).includes(p));
      return path ? Response.json(answers[path]) : new Response('', { status: 404 });
    };`;
  try {
    const { TMDB_TOKEN: _, ...env } = process.env;
    const job = spawn(
      process.execPath,
      [
        '--import',
        `data:text/javascript,${encodeURIComponent(fakeFetch)}`,
        resolve('scripts/build-showtimes.ts'),
      ],
      { cwd: folder, env },
    );
    let log = '';
    job.stdout.on('data', (text) => {
      log += text;
    });
    job.stderr.on('data', (text) => {
      log += text;
    });
    const exit = await new Promise<number | null>((done) => job.on('close', done));
    const file = join(folder, 'data/showtimes/showtimes.json');
    return { exit, log, file: existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null };
  } finally {
    rmSync(folder, { recursive: true });
  }
}

const today = dayInBuenosAires(new Date());
const tomorrow = daysAfter(today, 1);
const atlasOn = (day: string) => ({
  complejos: [
    {
      complejo: 'Atlas Sala Norte',
      funciones: [{ pelicula: 'Mar de fondo', fecha: day, hora: '20:00' }],
    },
  ],
});
const movies = { data: [{ corporateId: '5001', title: 'Mar de fondo' }] };
const theaters = { data: [{ id: 900, name: 'Sala Inventada', city: 'CABA' }] };

describe.concurrent('the showtimes job', { timeout: 30_000 }, () => {
  it('publishes nothing when both chains changed their format', async () => {
    const run = await runJob({
      'horarios.json': atlasOn(tomorrow.split('-').reverse().join('/')),
      theaters,
      movies,
      showtimes: { data: [{ corporateId: '5001', startsAt: `${tomorrow}T20:00:00.000Z` }] },
    });
    expect(run.log).toContain('Atlas: not read');
    expect(run.log).toContain('Cinemark Hoyts: not read');
    expect(run.exit).toBe(1);
  });

  it('publishes nothing when the chains were read and no film is left to show', async () => {
    const run = await runJob({
      'horarios.json': atlasOn(daysAfter(today, -30)),
      theaters,
      movies,
      showtimes: { data: [] },
    });
    expect(run.log).toContain('Atlas: 0 screenings');
    expect(run.exit).toBe(1);
  });

  it('publishes what one chain gives when the other changed, and names the one missing', async () => {
    const run = await runJob({
      'horarios.json': atlasOn(tomorrow),
      theaters: { data: [{ id: 900, name: 'Sala Inventada', city: 'Ciudad de Buenos Aires' }] },
      movies,
    });
    expect(run.exit).toBe(0);
    expect(run.file.films).toHaveLength(1);
    expect(run.file.missing).toEqual(['Cinemark Hoyts']);
  });
});
