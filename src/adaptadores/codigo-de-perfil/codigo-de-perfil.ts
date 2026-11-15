// El código de perfil es un texto que una persona le pasa a otra. No pasa por el servidor.
// Formato: "afinidad" + versión + "." + base64url de un JSON compacto comprimido con deflate.
import { deflateSync, Inflate } from 'fflate';
import type { Escala, Historial, Pelicula, Resultado, Vista } from '#dominio/historial.ts';
import {
  type ErrorDeCodigo,
  type NivelDeCodigo,
  type PerfilCompartido,
  recortar,
} from '#dominio/perfil-compartido.ts';

const VERSION = 1;
const PREFIJO = /^afinidad(\d+)\.(.*)$/s;

// Un código llega de otra persona: se le ponen topes antes de confiar en él.
const MAX_CARACTERES = 2_000_000;
const MAX_BYTES_DESCOMPRIMIDO = 5_000_000;
const MAX_PELICULAS = 50_000;
const MAX_TITULO = 300;
const MAX_REVISTAS = 1000;

export function armarCodigo(historial: Historial, nivel: NivelDeCodigo): string {
  const h = recortar(historial, nivel);
  const { min, max, paso } = h.escala;
  const compacto = {
    v: VERSION,
    o: h.origen,
    e: [min, max, paso],
    w: h.watchlist.map((p) => [p.titulo, p.anio]),
    // Sin la clave "h" el código es solo de watchlist.
    ...(nivel === 'historial' && {
      h: h.vistas.map((v) => [v.titulo, v.anio, v.puntaje, v.like ? 1 : 0, v.revistas]),
    }),
  };
  return empaquetar(JSON.stringify(compacto));
}

/** Comprime y codifica un texto con el prefijo de la versión actual. */
export function empaquetar(texto: string): string {
  const bytes = deflateSync(new TextEncoder().encode(texto), { level: 9 });
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  const base64url = btoa(binario).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  return `afinidad${VERSION}.${base64url}`;
}

export function abrirCodigo(texto: string): Resultado<PerfilCompartido, ErrorDeCodigo> {
  const ilegible = { ok: false, error: { tipo: 'codigo-ilegible' } } as const;
  if (texto.length > MAX_CARACTERES) return ilegible;
  const partes = PREFIJO.exec(texto.replace(/\s+/g, ''));
  if (!partes) return ilegible;
  const version = Number(partes[1]);
  if (version !== VERSION) return { ok: false, error: { tipo: 'version-desconocida', version } };

  const json = desempaquetar(partes[2] ?? '');
  if (json === null) return ilegible;

  let datos: unknown;
  try {
    datos = JSON.parse(json);
  } catch {
    return { ok: false, error: { tipo: 'codigo-invalido' } };
  }
  const perfil = validar(datos);
  return perfil ? { ok: true, valor: perfil } : { ok: false, error: { tipo: 'codigo-invalido' } };
}

function desempaquetar(base64url: string): string | null {
  if (base64url === '' || !/^[A-Za-z0-9_-]+$/.test(base64url)) return null;
  try {
    const binario = atob(base64url.replaceAll('-', '+').replaceAll('_', '/'));
    const comprimido = Uint8Array.from(binario, (c) => c.charCodeAt(0));
    // Se descomprime por partes para cortar a tiempo un código hecho para agotar la memoria.
    const partes: Uint8Array[] = [];
    let total = 0;
    const descompresor = new Inflate((parte) => {
      total += parte.length;
      if (total > MAX_BYTES_DESCOMPRIMIDO) throw new Error('demasiado grande');
      partes.push(parte);
    });
    for (let i = 0; i < comprimido.length; i += 0x10000) {
      const fin = i + 0x10000;
      descompresor.push(comprimido.subarray(i, fin), fin >= comprimido.length);
    }
    if (total === 0) return null;
    const bytes = new Uint8Array(total);
    let desde = 0;
    for (const parte of partes) {
      bytes.set(parte, desde);
      desde += parte.length;
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

const esObjeto = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const esNumero = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const esEntero = (x: unknown): x is number => esNumero(x) && Number.isInteger(x);

function validar(datos: unknown): PerfilCompartido | null {
  if (!esObjeto(datos) || datos.v !== VERSION) return null;
  if (datos.o !== 'letterboxd' && datos.o !== 'imdb') return null;

  const e = datos.e;
  if (!Array.isArray(e) || e.length !== 3 || !e.every(esNumero)) return null;
  const [min, max, paso] = e as [number, number, number];
  if (min >= max || paso <= 0) return null;
  const escala: Escala = { min, max, paso };

  const watchlist = lista(datos.w, (fila) => (fila.length === 2 ? pelicula(fila) : null));
  if (!watchlist) return null;

  const nivel: NivelDeCodigo = 'h' in datos ? 'historial' : 'watchlist';
  const vistas =
    nivel === 'watchlist'
      ? []
      : lista(datos.h, (fila) => (fila.length === 5 ? vista(fila, escala) : null));
  if (!vistas) return null;

  return { nivel, historial: { origen: datos.o, escala, vistas, watchlist } };
}

function lista<T>(x: unknown, leer: (fila: unknown[]) => T | null): T[] | null {
  if (!Array.isArray(x) || x.length > MAX_PELICULAS) return null;
  const salida: T[] = [];
  for (const fila of x) {
    const leida = Array.isArray(fila) ? leer(fila) : null;
    if (leida === null) return null;
    salida.push(leida);
  }
  return salida;
}

function pelicula(fila: unknown[]): Pelicula | null {
  const [titulo, anio] = fila;
  if (typeof titulo !== 'string' || titulo.length > MAX_TITULO) return null;
  if (anio !== null && !(esEntero(anio) && anio >= 1000 && anio <= 9999)) return null;
  return { titulo, anio };
}

function vista(fila: unknown[], escala: Escala): Vista | null {
  const base = pelicula(fila);
  const [, , puntaje, like, revistas] = fila;
  if (!base) return null;
  if (puntaje !== null && !(esNumero(puntaje) && puntaje >= escala.min && puntaje <= escala.max)) {
    return null;
  }
  if (like !== 0 && like !== 1) return null;
  if (!esEntero(revistas) || revistas < 0 || revistas > MAX_REVISTAS) return null;
  return { ...base, puntaje, like: like === 1, revistas };
}
