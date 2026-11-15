// Lo que una persona elige compartir con otra: solo su watchlist o su historial con puntajes.
import type { Historial } from './historial.ts';

export type NivelDeCodigo = 'watchlist' | 'historial';

export interface PerfilCompartido {
  nivel: NivelDeCodigo;
  historial: Historial;
}

export type ErrorDeCodigo =
  | { tipo: 'codigo-ilegible' }
  | { tipo: 'version-desconocida'; version: number }
  | { tipo: 'codigo-invalido' };

export interface LoQueLleva {
  enWatchlist: number;
  vistas: number;
  conPuntaje: number;
  llevaPuntajes: boolean;
}

/** Deja en el historial solo lo que corresponde al nivel elegido. */
export function recortar(historial: Historial, nivel: NivelDeCodigo): Historial {
  return nivel === 'historial' ? historial : { ...historial, vistas: [] };
}

/** Qué va a ver quien reciba el código, para mostrarlo antes de compartir. */
export function queLleva(historial: Historial, nivel: NivelDeCodigo): LoQueLleva {
  const { vistas, watchlist } = recortar(historial, nivel);
  const conPuntaje = vistas.filter((v) => v.puntaje !== null).length;
  return {
    enWatchlist: watchlist.length,
    vistas: vistas.length,
    conPuntaje,
    llevaPuntajes: conPuntaje > 0,
  };
}
