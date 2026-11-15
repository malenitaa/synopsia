import type { Historial } from './historial.ts';

/**
 * Lee un puntaje contra el uso que esa persona hace de la escala: cuántos desvíos por encima
 * o por debajo de su propia media. Así un 3 de quien puntúa bajo vale lo que un 4.5 de quien
 * puntúa alto. Si puntúa todo igual, no hay forma de distinguir y todo vale 0.
 */
export function enEscalaPropia(historial: Historial): (puntaje: number) => number {
  const puntajes = historial.vistas.flatMap((v) => (v.puntaje === null ? [] : [v.puntaje]));
  if (puntajes.length === 0) return () => 0;
  const media = puntajes.reduce((s, p) => s + p, 0) / puntajes.length;
  const desvio = Math.sqrt(puntajes.reduce((s, p) => s + (p - media) ** 2, 0) / puntajes.length);
  return (puntaje) => (desvio === 0 ? 0 : (puntaje - media) / desvio);
}
