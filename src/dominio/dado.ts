import type { Azar } from '#puertos/azar.ts';
import type { Pelicula, Resultado } from './historial.ts';

export type ErrorDelDado = { tipo: 'watchlist-vacia' };

/** Elige una película de la watchlist, todas con la misma probabilidad. */
export function tirarDado(
  watchlist: readonly Pelicula[],
  azar: Azar,
): Resultado<Pelicula, ErrorDelDado> {
  const elegida = watchlist[Math.floor(azar.siguiente() * watchlist.length)];
  return elegida ? { ok: true, valor: elegida } : { ok: false, error: { tipo: 'watchlist-vacia' } };
}
