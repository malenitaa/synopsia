// Lo que una persona trae de su export, antes de cruzarlo con el catálogo.

/** Hasta cruzarla con el catálogo, una película se identifica por título y año. */
export interface Pelicula {
  titulo: string;
  /** Algunas películas sin estrenar no tienen año. */
  anio: number | null;
}

/** Hasta cruzar con el catálogo, dos películas son la misma si coinciden título y año. */
export const clavePelicula = (p: Pelicula) => `${p.titulo}|${p.anio ?? ''}`;

/** Escala de puntajes de la fuente: cada persona se lee después contra su propio uso de ella. */
export interface Escala {
  min: number;
  max: number;
  paso: number;
}

export interface Vista extends Pelicula {
  puntaje: number | null;
  like: boolean;
  revistas: number;
}

export interface Historial {
  origen: 'letterboxd' | 'imdb';
  escala: Escala;
  vistas: Vista[];
  watchlist: Pelicula[];
}

/** Los errores nombran archivos y columnas esperadas, nunca contenido del archivo. */
export type ErrorDeImportacion =
  | { tipo: 'zip-ilegible' }
  | { tipo: 'no-es-un-export' }
  | { tipo: 'faltan-columnas'; archivo: string; faltan: string[] }
  | { tipo: 'valor-invalido'; archivo: string; columna: string; fila: number };

export type Resultado<T, E> = { ok: true; valor: T } | { ok: false; error: E };
