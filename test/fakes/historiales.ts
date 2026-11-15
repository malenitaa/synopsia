import type { Escala, Historial, Vista } from '#dominio/historial.ts';

export const LETTERBOXD: Escala = { min: 0.5, max: 5, paso: 0.5 };
export const IMDB: Escala = { min: 1, max: 10, paso: 1 };

type Fila = [titulo: string, puntaje: number | null, extra?: Partial<Vista>];

/** Historial sintético: todas las películas son del mismo año salvo que `extra` diga otra cosa. */
export function historial(filas: Fila[], escala: Escala = LETTERBOXD): Historial {
  return {
    origen: escala === IMDB ? 'imdb' : 'letterboxd',
    escala,
    vistas: filas.map(([titulo, puntaje, extra]) => ({
      titulo,
      anio: 2000,
      puntaje,
      like: false,
      revistas: 0,
      ...extra,
    })),
    watchlist: [],
  };
}
