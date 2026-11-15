import { describe, expect, it } from 'vitest';
import { favoritasQueLaOtraNoVio } from '#dominio/comparacion.ts';
import { historial } from '../fakes/historiales.ts';

const A = historial([
  ['Común', 5],
  ['Media', 3],
  ['Floja', 1],
  ['Favorita', 5],
  ['Buena', 4],
  ['Con like y sin puntaje', null, { like: true }],
  ['Vista sin más', null],
]);
const B = historial([['Común', 2]]);

describe('CA-50 · favoritas de una que la otra no vio', () => {
  it('dado dos perfiles, cuando se piden las favoritas de una que la otra no vio, entonces salen las que puntuó por encima de su media o les puso like, de la más alta a la más baja', () => {
    expect(favoritasQueLaOtraNoVio(A, B, 10).map((v) => v.titulo)).toEqual([
      'Favorita',
      'Buena',
      'Con like y sin puntaje',
    ]);
  });

  it('dado un tope, cuando se piden las favoritas, entonces no salen más que el tope', () => {
    expect(favoritasQueLaOtraNoVio(A, B, 1).map((v) => v.titulo)).toEqual(['Favorita']);
  });

  it('dado que la otra vio todo, cuando se piden las favoritas, entonces la lista sale vacía', () => {
    expect(favoritasQueLaOtraNoVio(B, A, 10)).toEqual([]);
  });
});
