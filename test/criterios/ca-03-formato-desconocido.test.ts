import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  archivosDesdeZip,
  leerExportLetterboxd,
} from '#adaptadores/letterboxd-export/leer-export.ts';
import { mensajeDeImportacion } from '#interfaz/mensajes-importacion.ts';

const texto = (s: string) => new TextEncoder().encode(s);
const VISTAS =
  'Date,Name,Year,Letterboxd URI\r\n2025-01-02,Película inventada,2019,https://boxd.it/1fA1\r\n';

function leer(archivos: Record<string, string>) {
  return leerExportLetterboxd(new Map(Object.entries(archivos).map(([k, v]) => [k, texto(v)])));
}

describe('CA-03 · formato desconocido', () => {
  it('dado un archivo con columnas que no se reconocen, cuando se intenta leer, entonces el error dice qué falta y cómo exportar bien', () => {
    const r = leer({
      'watched.csv': VISTAS,
      'ratings.csv': 'Date,Name,Year,Letterboxd URI,Stars\r\n',
    });
    expect(r).toEqual({
      ok: false,
      error: { tipo: 'faltan-columnas', archivo: 'ratings.csv', faltan: ['Rating'] },
    });
    if (r.ok) return;
    const mensaje = mensajeDeImportacion(r.error);
    expect(mensaje).toContain('ratings.csv');
    expect(mensaje).toContain('Rating');
    expect(mensaje).toContain('Export your data');
  });

  it('dado un zip sin watched.csv, cuando se intenta leer, entonces el error dice que no es un export de Letterboxd', () => {
    const zip = archivosDesdeZip(zipSync({ 'notas.csv': texto('a,b\r\n1,2\r\n') }));
    expect(zip.ok).toBe(true);
    if (!zip.ok) return;
    const r = leerExportLetterboxd(zip.valor);
    expect(r).toEqual({ ok: false, error: { tipo: 'no-es-un-export' } });
    if (!r.ok) expect(mensajeDeImportacion(r.error)).toContain('Export your data');
  });

  it('dado un archivo que no es un zip, cuando se intenta abrir, entonces el error lo dice', () => {
    const r = archivosDesdeZip(texto('esto no es un zip'));
    expect(r).toEqual({ ok: false, error: { tipo: 'zip-ilegible' } });
    if (!r.ok) expect(mensajeDeImportacion(r.error)).toContain('zip');
  });

  it('dado un puntaje fuera de la escala, cuando se lee, entonces el error dice archivo, columna y fila', () => {
    const r = leer({
      'watched.csv': VISTAS,
      'ratings.csv':
        'Date,Name,Year,Letterboxd URI,Rating\r\n2025-01-02,Película inventada,2019,https://boxd.it/1fA1,7\r\n',
    });
    expect(r).toEqual({
      ok: false,
      error: { tipo: 'valor-invalido', archivo: 'ratings.csv', columna: 'Rating', fila: 2 },
    });
  });

  it('dado un archivo que no se puede leer, cuando se registra el error, entonces el evento no lleva el contenido del archivo', () => {
    const secretos = ['TITULO-SECRETO', 'COLUMNA-SECRETA', 'https://boxd.it/secreto', '1999'];
    const casos = [
      leer({ 'watched.csv': `${secretos[1]},Name\r\n${secretos[0]},x\r\n` }),
      leer({
        'watched.csv': `Date,Name,Year,Letterboxd URI\r\n2025-01-02,${secretos[0]},abcd,${secretos[2]}\r\n`,
      }),
      leer({ 'otro.csv': `${secretos[0]},${secretos[3]}\r\n` }),
    ];
    for (const r of casos) {
      expect(r.ok).toBe(false);
      if (r.ok) continue;
      const evento = JSON.stringify(r.error) + mensajeDeImportacion(r.error);
      for (const s of secretos) expect(evento).not.toContain(s);
    }
  });
});
