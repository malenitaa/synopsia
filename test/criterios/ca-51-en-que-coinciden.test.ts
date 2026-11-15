import { describe, expect, it } from 'vitest';
import { dondeChocan, enQueCoinciden } from '#dominio/comparacion.ts';
import { historial } from '../fakes/historiales.ts';

// A puntúa alto y B bajo, casi con el mismo orden. Solo en F5 opinan distinto.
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

describe('CA-51 · en qué coinciden', () => {
  it('dado dos personas con escalas distintas, cuando se pide en qué coinciden, entonces salen las que las dos puntuaron por encima de su propia media, con los dos puntajes', () => {
    const coinciden = enQueCoinciden(A, B, 10);
    expect(coinciden.map((c) => c.pelicula.titulo)).toEqual(['F1', 'F2']);
    expect(coinciden[0]).toMatchObject({ a: 5, b: 3 });
  });

  it('dado una película en la que coinciden, cuando se pide dónde chocan, entonces no aparece', () => {
    const coinciden = enQueCoinciden(A, B, 10).map((c) => c.pelicula.titulo);
    const chocan = dondeChocan(A, B, 10).map((c) => c.pelicula.titulo);
    expect(chocan.filter((t) => coinciden.includes(t))).toEqual([]);
  });

  it('dado una persona que puntúa todo igual, cuando se pide en qué coinciden, entonces la lista sale vacía', () => {
    const plana = historial([
      ['F1', 4],
      ['F2', 4],
    ]);
    expect(enQueCoinciden(A, plana, 10)).toEqual([]);
  });
});
