import { describe, expect, it } from 'vitest';
import { errorEvent, reportError } from '#adapters/errors/report.ts';

// An error whose text carries what must never be reported.
function leaky(): Error {
  const error = new TypeError(
    'could not read "El faro del sur" (2019) rated 4.5 by someone_on_letterboxd: Date,Name,Year',
  );
  error.stack = [
    `TypeError: ${error.message}`,
    '    at readExport (/Users/someone/afinidad/src/adapters/letterboxd-export/read-export.ts:50:11)',
    '    at file:///var/task/src/composition.server.ts:44:10',
    'El faro del sur',
  ].join('\n');
  return error;
}
const SECRETS = ['faro', '2019', '4.5', 'someone', 'Date,Name', '/Users'];

describe('AC-30 · errors without data', () => {
  it('given an import or catalog error, when the monitoring event is built, then it carries no titles, usernames, ratings or file content', () => {
    const event = errorEvent(leaky(), { route: '/api/catalog/candidates', status: 500 });
    const sent = JSON.stringify(event);
    for (const secret of SECRETS) expect(sent, secret).not.toContain(secret);
    // What is left is enough to find the bug: the kind of error and where it was thrown.
    expect(event).toEqual({
      name: 'TypeError',
      route: '/api/catalog/candidates',
      status: 500,
      frames: ['readExport read-export.ts:50:11', 'composition.server.ts:44:10'],
    });
  });

  it('given something thrown that is not an error, when the event is built, then nothing of it is carried', () => {
    const event = errorEvent('El faro del sur, 4.5', { route: null, status: 500 });
    expect(event).toEqual({ name: 'unknown', route: null, status: 500, frames: [] });
  });

  it('given an error class with a name that is not a plain word, when the event is built, then the name is not trusted', () => {
    const error = new Error('x');
    error.name = 'El faro del sur';
    expect(errorEvent(error, { route: null, status: 500 }).name).toBe('unknown');
  });

  it('given an event, when it is reported, then one line with the event and nothing else is written', () => {
    const lines: string[] = [];
    reportError(errorEvent(leaky(), { route: '/compare', status: 500 }), (line) =>
      lines.push(line),
    );
    expect(lines).toHaveLength(1);
    for (const secret of SECRETS) expect(lines[0], secret).not.toContain(secret);
    expect(JSON.parse(lines[0] ?? '')).toMatchObject({ name: 'TypeError', route: '/compare' });
  });
});
