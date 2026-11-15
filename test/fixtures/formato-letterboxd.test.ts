import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Fija el formato del export de Letterboxd tal como se observó en un export real (11/2026).
// Si Letterboxd cambia el formato, se cambia primero este test y después el fixture.
const DIR = 'test/fixtures/letterboxd';

const ENCABEZADOS: Record<string, string> = {
  'watched.csv': 'Date,Name,Year,Letterboxd URI',
  'ratings.csv': 'Date,Name,Year,Letterboxd URI,Rating',
  'likes/films.csv': 'Date,Name,Year,Letterboxd URI',
  'diary.csv': 'Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date',
  'watchlist.csv': 'Date,Name,Year,Letterboxd URI',
};

// CSV con comillas: un campo va entre comillas solo si tiene coma o comillas, y "" es una comilla.
function parsear(texto: string): string[][] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let campo = '';
  let comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === ',') {
      fila.push(campo);
      campo = '';
    } else if (c === '\r' && texto[i + 1] === '\n') {
      fila.push(campo);
      filas.push(fila);
      fila = [];
      campo = '';
      i++;
    } else campo += c;
  }
  return filas;
}

function leer(archivo: string) {
  const crudo = readFileSync(join(DIR, archivo));
  const texto = crudo.toString('utf8');
  const [encabezado = [], ...filas] = parsear(texto);
  const col = (nombre: string) => {
    const j = encabezado.indexOf(nombre);
    return filas.map((f) => f[j] ?? '');
  };
  return { crudo, texto, encabezado, filas, col };
}

const clave = (a: ReturnType<typeof leer>) =>
  a.filas.map((_, i) => `${a.col('Name')[i]}|${a.col('Year')[i]}`);

describe('formato del export de Letterboxd', () => {
  for (const [archivo, encabezado] of Object.entries(ENCABEZADOS)) {
    describe(archivo, () => {
      const a = leer(archivo);

      it('tiene el encabezado exacto', () => {
        expect(a.texto.split('\r\n')[0]).toBe(encabezado);
      });

      it('es UTF-8 sin BOM y con fin de línea CRLF', () => {
        expect([...a.crudo.subarray(0, 3)]).not.toEqual([0xef, 0xbb, 0xbf]);
        expect(a.texto.endsWith('\r\n')).toBe(true);
        expect(a.texto.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
      });

      it('tiene fechas AAAA-MM-DD, años de cuatro cifras y URIs de boxd.it', () => {
        for (const f of a.col('Date')) expect(f).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        for (const y of a.col('Year')) expect(y).toMatch(/^\d{4}$/);
        for (const u of a.col('Letterboxd URI')) expect(u).toMatch(/^https:\/\/boxd\.it\/\w+$/);
      });
    });
  }

  it('los puntajes van de 0.5 a 5 de a medio punto, y los enteros sin decimales', () => {
    const validos = ['0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5'];
    for (const r of leer('ratings.csv').col('Rating')) expect(validos).toContain(r);
    for (const r of leer('diary.csv').col('Rating')) expect(['', ...validos]).toContain(r);
  });

  it('Rewatch es "Yes" o vacío', () => {
    for (const r of leer('diary.csv').col('Rewatch')) expect(['', 'Yes']).toContain(r);
  });

  it('puntajes y likes son de películas vistas, con la misma URI', () => {
    const vistas = new Set(leer('watched.csv').col('Letterboxd URI'));
    for (const u of leer('ratings.csv').col('Letterboxd URI')) expect(vistas.has(u)).toBe(true);
    for (const u of leer('likes/films.csv').col('Letterboxd URI')) expect(vistas.has(u)).toBe(true);
  });

  it('el diario usa URIs de entrada, así que se cruza por nombre y año', () => {
    const vistas = leer('watched.csv');
    const diario = leer('diary.csv');
    const urisVistas = new Set(vistas.col('Letterboxd URI'));
    for (const u of diario.col('Letterboxd URI')) expect(urisVistas.has(u)).toBe(false);
    const claves = new Set(clave(vistas));
    for (const k of clave(diario)) expect(claves.has(k)).toBe(true);
  });

  it('la watchlist no tiene películas vistas', () => {
    const vistas = new Set(clave(leer('watched.csv')));
    for (const k of clave(leer('watchlist.csv'))) expect(vistas.has(k)).toBe(false);
  });

  it('cubre los casos borde vistos en el export real', () => {
    const vistas = leer('watched.csv');
    const diario = leer('diary.csv');
    const nombres = vistas.col('Name');
    expect(nombres.some((n) => n.includes(','))).toBe(true);
    expect(nombres.some((n) => [...n].some((c) => c.charCodeAt(0) > 127))).toBe(true);
    expect(new Set(nombres).size).toBeLessThan(nombres.length);
    expect(vistas.filas.length).toBeGreaterThan(leer('ratings.csv').filas.length);
    expect(diario.col('Rewatch')).toContain('Yes');
    expect(diario.col('Rating')).toContain('');
  });

  // No aparecieron en el export real, pero el formato CSV los permite y el parser los tiene que aguantar.
  it('cubre comillas en un título y comas en los tags', () => {
    expect(
      leer('watched.csv')
        .col('Name')
        .some((n) => n.includes('"')),
    ).toBe(true);
    expect(
      leer('diary.csv')
        .col('Tags')
        .some((t) => t.includes(',')),
    ).toBe(true);
  });
});
