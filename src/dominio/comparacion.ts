// Lo que sale de cruzar dos historiales sin modelo: conteos y listas.
import { enEscalaPropia } from './escala-propia.ts';
import { clavePelicula, type Historial, type Pelicula, type Vista } from './historial.ts';

export interface Conteos {
  soloA: number;
  lasDos: number;
  soloB: number;
  puntuadasPorLasDos: number;
  aMasAlto: number;
  iguales: number;
  bMasAlto: number;
}

/** Una película que puntuaron las dos, con los puntajes tal como los pusieron. */
export interface PuntajesDeLasDos {
  pelicula: Pelicula;
  a: number;
  b: number;
}

const TOLERANCIA = 1e-9;

const indice = (h: Historial) => new Map(h.vistas.map((v) => [clavePelicula(v), v]));

function vistasPorLasDos(a: Historial, b: Historial): [Vista, Vista][] {
  const deB = indice(b);
  return a.vistas.flatMap((va): [Vista, Vista][] => {
    const vb = deB.get(clavePelicula(va));
    return vb ? [[va, vb]] : [];
  });
}

/** "Quién puntúa más alto" compara los puntajes como se pusieron, llevados a la misma escala. */
export function contar(a: Historial, b: Historial): Conteos {
  const posicion = (h: Historial, p: number) => (p - h.escala.min) / (h.escala.max - h.escala.min);
  const comunes = vistasPorLasDos(a, b);
  const conteos: Conteos = {
    soloA: a.vistas.length - comunes.length,
    lasDos: comunes.length,
    soloB: b.vistas.length - comunes.length,
    puntuadasPorLasDos: 0,
    aMasAlto: 0,
    iguales: 0,
    bMasAlto: 0,
  };
  for (const [va, vb] of comunes) {
    if (va.puntaje === null || vb.puntaje === null) continue;
    conteos.puntuadasPorLasDos++;
    const diferencia = posicion(a, va.puntaje) - posicion(b, vb.puntaje);
    if (Math.abs(diferencia) < TOLERANCIA) conteos.iguales++;
    else if (diferencia > 0) conteos.aMasAlto++;
    else conteos.bMasAlto++;
  }
  return conteos;
}

/** Las que `de` puntuó por encima de su media o les puso like, y `otra` no vio. */
export function favoritasQueLaOtraNoVio(de: Historial, otra: Historial, cuantas: number): Vista[] {
  const propia = enEscalaPropia(de);
  const vioLaOtra = indice(otra);
  // Una con like y sin puntaje va después de las puntuadas: se sabe que gustó, no cuánto.
  const valor = (v: Vista) => (v.puntaje === null ? 0 : propia(v.puntaje));
  return de.vistas
    .filter((v) => !vioLaOtra.has(clavePelicula(v)) && (v.like || valor(v) > TOLERANCIA))
    .sort(
      (x, y) =>
        valor(y) - valor(x) ||
        Number(y.like) - Number(x.like) ||
        y.revistas - x.revistas ||
        x.titulo.localeCompare(y.titulo),
    )
    .slice(0, cuantas);
}

interface EnEscalaPropia extends PuntajesDeLasDos {
  za: number;
  zb: number;
}

function puntuadasPorLasDos(a: Historial, b: Historial): EnEscalaPropia[] {
  const propiaA = enEscalaPropia(a);
  const propiaB = enEscalaPropia(b);
  return vistasPorLasDos(a, b).flatMap(([va, vb]) =>
    va.puntaje === null || vb.puntaje === null
      ? []
      : [
          {
            pelicula: { titulo: va.titulo, anio: va.anio },
            a: va.puntaje,
            b: vb.puntaje,
            za: propiaA(va.puntaje),
            zb: propiaB(vb.puntaje),
          },
        ],
  );
}

const sinEscala = ({ pelicula, a, b }: EnEscalaPropia): PuntajesDeLasDos => ({ pelicula, a, b });

/** Las que las dos puntuaron por encima de su propia media, primero las que más les gustaron a ambas. */
export function enQueCoinciden(a: Historial, b: Historial, cuantas: number): PuntajesDeLasDos[] {
  return puntuadasPorLasDos(a, b)
    .filter((p) => p.za > TOLERANCIA && p.zb > TOLERANCIA)
    .sort(
      (x, y) =>
        Math.min(y.za, y.zb) - Math.min(x.za, x.zb) ||
        x.pelicula.titulo.localeCompare(y.pelicula.titulo),
    )
    .slice(0, cuantas)
    .map(sinEscala);
}

/**
 * Las que a una le gustaron más que su media y a la otra menos, primero las que más las
 * separan. Si a las dos les gustó, no es un choque aunque una la quiera más.
 */
export function dondeChocan(a: Historial, b: Historial, cuantas: number): PuntajesDeLasDos[] {
  const distancia = (p: EnEscalaPropia) => Math.abs(p.za - p.zb);
  return puntuadasPorLasDos(a, b)
    .filter((p) => p.za * p.zb < -TOLERANCIA)
    .sort(
      (x, y) => distancia(y) - distancia(x) || x.pelicula.titulo.localeCompare(y.pelicula.titulo),
    )
    .slice(0, cuantas)
    .map(sinEscala);
}
