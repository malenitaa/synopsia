// Lee el export de Letterboxd en el navegador. El archivo nunca sale del dispositivo.
import { unzipSync } from 'fflate';
import {
  clavePelicula,
  type ErrorDeImportacion,
  type Historial,
  type Pelicula,
  type Resultado,
  type Vista,
} from '#dominio/historial.ts';
import { tablaConColumnas } from '../csv.ts';

/** Ruta relativa dentro del export → contenido. Sale de un zip o de una carpeta ya descomprimida. */
export type ArchivosDeExport = Map<string, Uint8Array>;

const COLUMNAS = {
  'watched.csv': ['Name', 'Year', 'Letterboxd URI'],
  'ratings.csv': ['Name', 'Year', 'Letterboxd URI', 'Rating'],
  'likes/films.csv': ['Name', 'Year', 'Letterboxd URI'],
  'diary.csv': ['Name', 'Year', 'Rating', 'Rewatch'],
  'watchlist.csv': ['Name', 'Year'],
} as const;

type Archivo = keyof typeof COLUMNAS;
type Fila = Record<string, string>;

const PUNTAJES = new Set(['0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5']);

class ErrorDeLectura extends Error {
  readonly detalle: ErrorDeImportacion;
  constructor(detalle: ErrorDeImportacion) {
    super(detalle.tipo);
    this.detalle = detalle;
  }
}

export function archivosDesdeZip(zip: Uint8Array): Resultado<ArchivosDeExport, ErrorDeImportacion> {
  try {
    const entradas = unzipSync(zip);
    const archivos: ArchivosDeExport = new Map();
    for (const [ruta, contenido] of Object.entries(entradas)) {
      if (!ruta.endsWith('/')) archivos.set(ruta, contenido);
    }
    return { ok: true, valor: archivos };
  } catch {
    return { ok: false, error: { tipo: 'zip-ilegible' } };
  }
}

export function leerExportLetterboxd(
  archivos: ArchivosDeExport,
): Resultado<Historial, ErrorDeImportacion> {
  try {
    return { ok: true, valor: leer(archivos) };
  } catch (e) {
    if (e instanceof ErrorDeLectura) return { ok: false, error: e.detalle };
    throw e;
  }
}

function leer(archivos: ArchivosDeExport): Historial {
  // El export puede venir con los archivos en la raíz o dentro de una carpeta. Se toma el
  // watched.csv menos profundo, así no se confunde con los de deleted/ u orphaned/.
  const raiz = [...archivos.keys()]
    .filter(
      (r) => !r.startsWith('__MACOSX/') && (r === 'watched.csv' || r.endsWith('/watched.csv')),
    )
    .sort((a, b) => a.length - b.length)[0];
  if (raiz === undefined) throw new ErrorDeLectura({ tipo: 'no-es-un-export' });
  const prefijo = raiz.slice(0, -'watched.csv'.length);

  const tabla = (archivo: Archivo): Fila[] => {
    const bytes = archivos.get(prefijo + archivo);
    if (bytes === undefined) return [];
    const r = tablaConColumnas(new TextDecoder().decode(bytes), COLUMNAS[archivo]);
    if (!r.ok) throw new ErrorDeLectura({ tipo: 'faltan-columnas', archivo, faltan: r.faltan });
    return r.tabla.filas;
  };

  const vistas = new Map<string, Vista>();
  const porTituloYAnio = new Map<string, Vista>();
  const vista = (archivo: Archivo, f: Fila, i: number): Vista => {
    const id = f['Letterboxd URI'] ?? '';
    const existente = vistas.get(id);
    if (existente) return existente;
    const nueva: Vista = { ...pelicula(archivo, f, i), puntaje: null, like: false, revistas: 0 };
    vistas.set(id, nueva);
    porTituloYAnio.set(clavePelicula(nueva), nueva);
    return nueva;
  };

  for (const [i, f] of tabla('watched.csv').entries()) vista('watched.csv', f, i);
  for (const [i, f] of tabla('ratings.csv').entries()) {
    vista('ratings.csv', f, i).puntaje = puntaje('ratings.csv', f.Rating ?? '', i, false);
  }
  for (const [i, f] of tabla('likes/films.csv').entries())
    vista('likes/films.csv', f, i).like = true;
  // El diario tiene una URI por entrada, no por película: se cruza por título y año.
  for (const [i, f] of tabla('diary.csv').entries()) {
    puntaje('diary.csv', f.Rating ?? '', i, true);
    if (f.Rewatch !== 'Yes') continue;
    const p = pelicula('diary.csv', f, i);
    const v = porTituloYAnio.get(clavePelicula(p));
    if (v) v.revistas++;
    else {
      const nueva: Vista = { ...p, puntaje: null, like: false, revistas: 1 };
      vistas.set(`diario:${clavePelicula(p)}`, nueva);
      porTituloYAnio.set(clavePelicula(p), nueva);
    }
  }

  return {
    origen: 'letterboxd',
    escala: { min: 0.5, max: 5, paso: 0.5 },
    vistas: [...vistas.values()],
    watchlist: tabla('watchlist.csv').map((f, i) => pelicula('watchlist.csv', f, i)),
  };
}

// Las filas se cuentan como en una planilla: la 1 es el encabezado.
function pelicula(archivo: Archivo, f: Fila, i: number): Pelicula {
  const anio = f.Year ?? '';
  if (anio !== '' && !/^\d{4}$/.test(anio)) {
    throw new ErrorDeLectura({ tipo: 'valor-invalido', archivo, columna: 'Year', fila: i + 2 });
  }
  return { titulo: f.Name ?? '', anio: anio === '' ? null : Number(anio) };
}

function puntaje(archivo: Archivo, valor: string, i: number, puedeFaltar: boolean) {
  if (valor === '' && puedeFaltar) return null;
  if (!PUNTAJES.has(valor)) {
    throw new ErrorDeLectura({ tipo: 'valor-invalido', archivo, columna: 'Rating', fila: i + 2 });
  }
  return Number(valor);
}
