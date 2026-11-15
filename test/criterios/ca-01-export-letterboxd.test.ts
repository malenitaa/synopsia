import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { zipSync } from 'fflate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  archivosDesdeZip,
  leerExportLetterboxd,
} from '#adaptadores/letterboxd-export/leer-export.ts';

const FIXTURE = 'test/fixtures/letterboxd';

function archivosDelFixture(prefijo = ''): Map<string, Uint8Array> {
  const archivos = new Map<string, Uint8Array>();
  const recorrer = (dir: string) => {
    for (const nombre of readdirSync(dir)) {
      const ruta = join(dir, nombre);
      if (statSync(ruta).isDirectory()) recorrer(ruta);
      else archivos.set(prefijo + relative(FIXTURE, ruta), new Uint8Array(readFileSync(ruta)));
    }
  };
  recorrer(FIXTURE);
  return archivos;
}

function zipDelFixture(prefijo = ''): Uint8Array {
  return zipSync(Object.fromEntries(archivosDelFixture(prefijo)));
}

function leerZip(zip: Uint8Array) {
  const archivos = archivosDesdeZip(zip);
  if (!archivos.ok) throw new Error(`no se pudo abrir el zip: ${archivos.error.tipo}`);
  const historial = leerExportLetterboxd(archivos.valor);
  if (!historial.ok) throw new Error(`no se pudo leer el export: ${historial.error.tipo}`);
  return historial.valor;
}

const buscar = (h: ReturnType<typeof leerZip>, titulo: string, anio: number) =>
  h.vistas.find((v) => v.titulo === titulo && v.anio === anio);

afterEach(() => vi.restoreAllMocks());

describe('CA-01 · export de Letterboxd', () => {
  it('dado un zip de export de Letterboxd, cuando se lee, entonces salen puntajes, vistas, likes, revistas y watchlist', () => {
    const h = leerZip(zipDelFixture());

    expect(h.origen).toBe('letterboxd');
    expect(h.escala).toEqual({ min: 0.5, max: 5, paso: 0.5 });
    expect(h.vistas).toHaveLength(8);
    expect(h.vistas.filter((v) => v.puntaje !== null)).toHaveLength(6);
    expect(h.vistas.filter((v) => v.like)).toHaveLength(3);
    expect(h.watchlist.map((p) => p.titulo)).toEqual([
      'Mañana será otro año',
      'Ruta 40, ida y vuelta',
      'Los otros de enfrente',
    ]);

    expect(buscar(h, 'El faro del sur', 2019)).toEqual({
      titulo: 'El faro del sur',
      anio: 2019,
      puntaje: 4.5,
      like: true,
      revistas: 1,
    });
    expect(buscar(h, 'Niebla, otra vez', 2021)?.puntaje).toBe(3);
    expect(buscar(h, 'Un "buen" día', 2008)?.puntaje).toBe(0.5);
    expect(buscar(h, 'Suspiro', 1977)?.puntaje).toBe(2.5);
    expect(buscar(h, 'Suspiro', 2018)?.puntaje).toBe(4);
    expect(buscar(h, 'Café con lluvia', 2015)).toMatchObject({ puntaje: null, like: true });
    expect(buscar(h, 'La última función', 2024)).toMatchObject({ puntaje: null, like: false });
  });

  it('dado el export dentro de una carpeta del zip, cuando se lee, entonces sale lo mismo', () => {
    expect(leerZip(zipDelFixture('letterboxd-alguien-2026-01-01-00-00-utc/'))).toEqual(
      leerZip(zipDelFixture()),
    );
  });

  it('dado la carpeta ya descomprimida, cuando se lee, entonces usa el diario de arriba y no el de deleted/', () => {
    const archivos = archivosDelFixture('carpeta/');
    archivos.set(
      'carpeta/deleted/diary.csv',
      new TextEncoder().encode(
        'Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date\r\n2025-01-01,El faro del sur,2019,https://boxd.it/zZ9z,1,Yes,,2025-01-01\r\n',
      ),
    );
    const h = leerExportLetterboxd(archivos);
    expect(h.ok && buscar(h.valor, 'El faro del sur', 2019)?.revistas).toBe(1);
  });

  it('dado un zip de export, cuando se lee, entonces ningún pedido de red lleva el contenido del archivo', () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    leerZip(zipDelFixture());
    expect(fetch).not.toHaveBeenCalled();
  });
});
