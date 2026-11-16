import { describe, expect, it } from 'vitest';
import { countFilms } from '#domain/comparison.ts';
import { recognizeHistory } from '#domain/film-recognition.ts';
import { en } from '#ui/i18n/en.ts';
import { es } from '#ui/i18n/es.ts';
import { unreachableCatalog } from '../fakes/catalog.ts';
import { history } from '../fakes/histories.ts';

const A = history([
  ['Shared', 5],
  ['Only A', 3],
]);
const B = history([['Shared', 4]]);

describe('AC-07 · catalog down', () => {
  it('given the catalog does not respond, when two profiles are compared, then a result comes out with the films in common and a notice of missing attributes', async () => {
    const recognition = await recognizeHistory(A, unreachableCatalog);
    expect(recognition).toEqual({ ok: false, error: { kind: 'catalog-unavailable' } });

    // The comparison needs nothing from the catalog: it still counts the films in common.
    expect(countFilms(A, B)).toMatchObject({ onlyA: 1, both: 1, onlyB: 0 });

    expect(en.recognition.unavailable).toContain('could not reach the film catalog');
    expect(en.compare.noCatalog).toContain('only the films you both watched');
    expect(es.recognition.unavailable).toContain('No pudimos llegar al catálogo');
    expect(es.compare.noCatalog).toContain('solo las películas que vieron las dos');
  });

  it.todo(
    'given the catalog does not respond, when two profiles are compared, then the interval is wider than with attributes',
  );
});
