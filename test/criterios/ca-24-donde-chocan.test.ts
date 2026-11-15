import { describe, expect, it } from 'vitest';
import { dondeChocan } from '#dominio/comparacion.ts';
import { historial } from '../fakes/historiales.ts';

// En estrellas, F1 a F4 difieren 2 puntos y F5 ninguno. Pero A puntúa alto y B bajo:
// leídas en la escala de cada una, F1 a F4 son acuerdos y F5 es el choque.
const A = historial([
  ['F1', 5],
  ['F2', 4.5],
  ['F3', 4],
  ['F4', 3.5],
  ['F5', 3],
]);
const B = historial([
  ['F1', 3],
  ['F2', 2.5],
  ['F3', 2],
  ['F4', 1.5],
  ['F5', 3],
]);

describe('CA-24 · dónde chocan', () => {
  it('dado películas que vieron las dos, cuando se muestra el resultado, entonces aparece la película en la que más difieren', () => {
    const choques = dondeChocan(A, B, 10);
    expect(choques).toEqual([{ pelicula: { titulo: 'F5', anio: 2000 }, a: 3, b: 3 }]);
  });

  it('dado varios choques, cuando se pide dónde chocan, entonces van del más grande al más chico y respetan el tope', () => {
    const a = historial([
      ['H1', 5],
      ['H2', 4],
      ['H3', 2],
      ['H4', 1],
    ]);
    const b = historial([
      ['H1', 1],
      ['H2', 2],
      ['H3', 4],
      ['H4', 5],
    ]);
    expect(dondeChocan(a, b, 10).map((c) => c.pelicula.titulo)).toEqual(['H1', 'H4', 'H2', 'H3']);
    expect(dondeChocan(a, b, 2)).toHaveLength(2);
  });

  it('dado dos personas con el mismo orden y escalas distintas, cuando se pide dónde chocan, entonces no hay choques', () => {
    const alta = historial([
      ['G1', 5],
      ['G2', 4],
      ['G3', 3],
    ]);
    const baja = historial([
      ['G1', 3],
      ['G2', 2],
      ['G3', 1],
    ]);
    expect(dondeChocan(alta, baja, 10)).toEqual([]);
  });
});
