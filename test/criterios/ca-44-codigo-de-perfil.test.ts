import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  abrirCodigo,
  armarCodigo,
  empaquetar,
} from '#adaptadores/codigo-de-perfil/codigo-de-perfil.ts';
import { leerExportLetterboxd } from '#adaptadores/letterboxd-export/leer-export.ts';
import { queLleva } from '#dominio/perfil-compartido.ts';
import { descripcionDeLoQueLleva, mensajeDeCodigo } from '#interfaz/mensajes-codigo.ts';

const FIXTURE = 'test/fixtures/letterboxd';

function historialDelFixture() {
  const archivos = new Map<string, Uint8Array>();
  const recorrer = (dir: string) => {
    for (const nombre of readdirSync(dir)) {
      const ruta = join(dir, nombre);
      if (statSync(ruta).isDirectory()) recorrer(ruta);
      else archivos.set(relative(FIXTURE, ruta), new Uint8Array(readFileSync(ruta)));
    }
  };
  recorrer(FIXTURE);
  const r = leerExportLetterboxd(archivos);
  if (!r.ok) throw new Error('el fixture no se pudo leer');
  return r.valor;
}

const H = historialDelFixture();

describe('CA-44 · código de perfil', () => {
  it('dado un export, cuando se arma el código de perfil, entonces lleva solo la watchlist si la persona eligió eso', () => {
    const abierto = abrirCodigo(armarCodigo(H, 'watchlist'));
    expect(abierto).toEqual({
      ok: true,
      valor: { nivel: 'watchlist', historial: { ...H, vistas: [] } },
    });
  });

  it('dado un export, cuando se arma el código con historial, entonces al abrirlo sale el mismo historial con sus puntajes', () => {
    const abierto = abrirCodigo(armarCodigo(H, 'historial'));
    expect(abierto).toEqual({ ok: true, valor: { nivel: 'historial', historial: H } });
  });

  it('dado un código armado, cuando se muestra antes de compartir, entonces la pantalla dice si lleva puntajes', () => {
    const conHistorial = queLleva(H, 'historial');
    expect(conHistorial).toEqual({ enWatchlist: 3, vistas: 8, conPuntaje: 6, llevaPuntajes: true });
    expect(descripcionDeLoQueLleva(conHistorial)).toContain('ve todos tus puntajes');

    const soloWatchlist = queLleva(H, 'watchlist');
    expect(soloWatchlist).toEqual({
      enWatchlist: 3,
      vistas: 0,
      conPuntaje: 0,
      llevaPuntajes: false,
    });
    expect(descripcionDeLoQueLleva(soloWatchlist)).toContain('No lleva tus puntajes');
  });

  it('dado un código pegado con espacios y saltos de línea, cuando se abre, entonces se lee igual', () => {
    const codigo = armarCodigo(H, 'historial');
    const partido = `  ${codigo.slice(0, 40)}\n${codigo.slice(40, 90)} \r\n${codigo.slice(90)}\n`;
    expect(abrirCodigo(partido)).toEqual(abrirCodigo(codigo));
  });

  it('dado un texto que no es un código, cuando se abre, entonces el error lo dice y explica cómo conseguir uno', () => {
    for (const texto of ['', 'hola', 'afinidad1.', 'afinidad1.%%%%', 'afinidad1.AAAA']) {
      const r = abrirCodigo(texto);
      expect(r).toEqual({ ok: false, error: { tipo: 'codigo-ilegible' } });
      if (!r.ok) expect(mensajeDeCodigo(r.error)).toContain('armarlo de nuevo');
    }
  });

  it('dado un código de una versión que no se conoce, cuando se abre, entonces el error dice la versión', () => {
    const r = abrirCodigo(armarCodigo(H, 'watchlist').replace('afinidad1.', 'afinidad7.'));
    expect(r).toEqual({ ok: false, error: { tipo: 'version-desconocida', version: 7 } });
  });

  it('dado un código bien empaquetado con datos que no corresponden, cuando se abre, entonces se rechaza entero', () => {
    const base = { v: 1, o: 'letterboxd', e: [0.5, 5, 0.5], w: [] };
    const malos = [
      'no es json',
      JSON.stringify([1, 2, 3]),
      JSON.stringify({ ...base, o: 'otra-fuente' }),
      JSON.stringify({ ...base, e: [5, 0.5, 0.5] }),
      JSON.stringify({ ...base, w: [['Sin año válido', '2020']] }),
      JSON.stringify({ ...base, w: [[42, 2020]] }),
      JSON.stringify({ ...base, h: [['Puntaje fuera de escala', 2020, 9, 0, 0]] }),
      JSON.stringify({ ...base, h: [['Like raro', 2020, 4, 'sí', 0]] }),
      JSON.stringify({ ...base, h: [['Revistas negativas', 2020, 4, 0, -1]] }),
      JSON.stringify({ ...base, w: [['x'.repeat(301), 2020]] }),
    ];
    for (const malo of malos) {
      expect(abrirCodigo(empaquetar(malo)), malo.slice(0, 40)).toEqual({
        ok: false,
        error: { tipo: 'codigo-invalido' },
      });
    }
  });

  it('dado un código que al descomprimirse es enorme, cuando se abre, entonces se corta sin colgar la página', () => {
    const bomba = empaquetar(' '.repeat(12_000_000));
    expect(bomba.length).toBeLessThan(100_000);
    expect(abrirCodigo(bomba)).toEqual({ ok: false, error: { tipo: 'codigo-ilegible' } });
  });

  it('dado un código que no se puede abrir, cuando se arma el error, entonces no lleva el contenido del código', () => {
    const secreto = 'TITULO-SECRETO';
    const r = abrirCodigo(
      empaquetar(JSON.stringify({ v: 1, o: 'x', e: [0.5, 5, 0.5], w: [[secreto, 2020]] })),
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(JSON.stringify(r.error) + mensajeDeCodigo(r.error)).not.toContain(secreto);
  });
});
