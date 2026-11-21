import { describe, expect, it } from 'vitest';
import { readLetterboxdExport } from '#adapters/letterboxd-export/read-export.ts';
import { buildCode, openCode, pack } from '#adapters/profile-code/profile-code.ts';
import { codeContents } from '#domain/shared-profile.ts';
import { en } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';
import { codeContentsDescription, codeErrorMessage } from '#ui/messages.ts';
import { fixtureFiles } from '../fakes/fixture-export.ts';

function fixtureHistory() {
  const r = readLetterboxdExport(fixtureFiles());
  if (!r.ok) throw new Error('the fixture could not be read');
  return r.value;
}

const H = fixtureHistory();

describe('AC-44 · profile code', () => {
  it('given an export, when the profile code is built, then it carries only the watchlist if the person chose that', () => {
    expect(openCode(buildCode(H, 'watchlist'))).toEqual({
      ok: true,
      value: { level: 'watchlist', history: { ...H, watched: [] } },
    });
  });

  it('given an export, when the code with history is built, then opening it gives the same history with its ratings', () => {
    expect(openCode(buildCode(H, 'history'))).toEqual({
      ok: true,
      value: { level: 'history', history: H },
    });
  });

  it('given a built code, when it is shown before sharing, then the screen says whether it carries ratings', () => {
    const withHistory = codeContents(H, 'history');
    expect(withHistory).toEqual({ inWatchlist: 3, watched: 8, rated: 6, includesRatings: true });
    expect(codeContentsDescription(en, withHistory)).toContain('sees all your ratings');
    expect(codeContentsDescription(es, withHistory)).toContain('ve todos tus puntajes');

    const watchlistOnly = codeContents(H, 'watchlist');
    expect(watchlistOnly).toEqual({ inWatchlist: 3, watched: 0, rated: 0, includesRatings: false });
    expect(codeContentsDescription(en, watchlistOnly)).toContain('does not carry your ratings');
    expect(codeContentsDescription(es, watchlistOnly)).toContain('No lleva tus puntajes');
  });

  it('given a code pasted with spaces and line breaks, when it is opened, then it reads the same', () => {
    const code = buildCode(H, 'history');
    const split = `  ${code.slice(0, 40)}\n${code.slice(40, 90)} \r\n${code.slice(90)}\n`;
    expect(openCode(split)).toEqual(openCode(code));
  });

  it('given a code built today, when it is read, then it starts with the name of the site', () => {
    expect(buildCode(H, 'watchlist')).toMatch(/^synopsia1\.[\w-]+$/);
  });

  it('given a code built when the site had its first name, when it is opened, then it still opens', () => {
    const code = buildCode(H, 'history');
    const old = code.replace('synopsia1.', 'afinidad1.');
    expect(old).not.toBe(code);
    expect(openCode(old)).toEqual(openCode(code));
    expect(openCode(old).ok).toBe(true);
  });

  it('given a text that is not a code, when it is opened, then the error says so and explains how to get one', () => {
    for (const text of [
      '',
      'hello',
      'synopsia1.',
      'synopsia1.%%%%',
      'synopsia1.AAAA',
      'afinidad1.',
      'other1.AAAA',
    ]) {
      const r = openCode(text);
      expect(r).toEqual({ ok: false, error: { kind: 'unreadable-code' } });
      if (r.ok) continue;
      expect(codeErrorMessage(en, r.error)).toContain('built again');
      expect(codeErrorMessage(es, r.error)).toContain('armarlo de nuevo');
    }
  });

  it('given a code from a version that is not known, when it is opened, then the error says the version', () => {
    const r = openCode(buildCode(H, 'watchlist').replace('synopsia1.', 'synopsia7.'));
    expect(r).toEqual({ ok: false, error: { kind: 'unknown-version', version: 7 } });
    if (!r.ok) expect(codeErrorMessage(en, r.error)).toContain('version 7');
  });

  it('given a well packed code with data that does not belong, when it is opened, then it is rejected whole', () => {
    const base = { v: 1, o: 'letterboxd', e: [0.5, 5, 0.5], w: [] };
    const bad = [
      'not json',
      JSON.stringify([1, 2, 3]),
      JSON.stringify({ ...base, o: 'another-source' }),
      JSON.stringify({ ...base, e: [5, 0.5, 0.5] }),
      JSON.stringify({ ...base, w: [['No valid year', '2020']] }),
      JSON.stringify({ ...base, w: [[42, 2020]] }),
      JSON.stringify({ ...base, h: [['Rating outside the scale', 2020, 9, 0, 0]] }),
      JSON.stringify({ ...base, h: [['Odd like', 2020, 4, 'yes', 0]] }),
      JSON.stringify({ ...base, h: [['Negative rewatches', 2020, 4, 0, -1]] }),
      JSON.stringify({ ...base, w: [['x'.repeat(301), 2020]] }),
    ];
    for (const text of bad) {
      expect(openCode(pack(text)), text.slice(0, 40)).toEqual({
        ok: false,
        error: { kind: 'invalid-code' },
      });
    }
  });

  it('given a code that inflates to something huge, when it is opened, then it is cut off without hanging the page', () => {
    const bomb = pack(' '.repeat(12_000_000));
    expect(bomb.length).toBeLessThan(100_000);
    expect(openCode(bomb)).toEqual({ ok: false, error: { kind: 'unreadable-code' } });
  });

  it('given a code that cannot be opened, when the error is built, then it does not carry the content of the code', () => {
    const secret = 'SECRET-TITLE';
    const r = openCode(
      pack(JSON.stringify({ v: 1, o: 'x', e: [0.5, 5, 0.5], w: [[secret, 2020]] })),
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    const event =
      JSON.stringify(r.error) + codeErrorMessage(en, r.error) + codeErrorMessage(es, r.error);
    expect(event).not.toContain(secret);
  });
});
