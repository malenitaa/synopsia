import { describe, expect, it } from 'vitest';
import { contar } from '#dominio/comparacion.ts';
import { historial, IMDB } from '../fakes/historiales.ts';

const A = historial([
  ['P1', 5],
  ['P2', 5],
  ['P3', 3],
  ['P4', 1],
  ['P5', 4],
  ['P6', 4],
  ['Solo A 1', 5],
  ['Solo A 2', 2],
  ['Solo A 3', null],
]);
const B = historial([
  ['P1', 3],
  ['P2', 2.5],
  ['P3', 2],
  ['P4', 3],
  ['P5', null],
  ['P6', 4],
  ['Solo B 1', 4],
]);

describe('CA-49 · conteos y quién puntúa más alto', () => {
  it('dado dos perfiles, cuando se muestra la compatibilidad, entonces se ven las películas que vio solo una, las dos y solo la otra', () => {
    expect(contar(A, B)).toMatchObject({ soloA: 3, lasDos: 6, soloB: 1 });
    expect(contar(B, A)).toMatchObject({ soloA: 1, lasDos: 6, soloB: 3 });
  });

  it('dado las películas que vieron las dos, cuando se cuentan, entonces se ve quién puntúa más alto en cuántas', () => {
    // P5 no cuenta: una de las dos no la puntuó.
    expect(contar(A, B)).toMatchObject({
      puntuadasPorLasDos: 5,
      aMasAlto: 3,
      iguales: 1,
      bMasAlto: 1,
    });
  });

  it('dado un historial de Letterboxd y uno de IMDb, cuando se cuentan, entonces 4.5 de 5 es igual a 9 de 10', () => {
    const lb = historial([
      ['X', 4.5],
      ['Y', 4],
    ]);
    const imdb = historial(
      [
        ['X', 9],
        ['Y', 9],
      ],
      IMDB,
    );
    expect(contar(lb, imdb)).toMatchObject({ aMasAlto: 0, iguales: 1, bMasAlto: 1 });
  });

  it('dado la misma película con el mismo título y otro año, cuando se cuentan, entonces son películas distintas', () => {
    const a = historial([['Suspiro', 4, { anio: 1977 }]]);
    const b = historial([['Suspiro', 4, { anio: 2018 }]]);
    expect(contar(a, b)).toMatchObject({ soloA: 1, lasDos: 0, soloB: 1 });
  });
});
