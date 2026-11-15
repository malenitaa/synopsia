import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// El dominio y sus puertos se prueban sin red y sin frameworks: solo se importan entre sí
// y no usan ni red ni azar sin semilla.
const ADENTRO = [resolve('src/dominio'), resolve('src/puertos')];
const PROHIBIDO = /\b(fetch|XMLHttpRequest|WebSocket|localStorage|Math\.random)\b/;
const IMPORT = /(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return archivos(p);
    return /\.(ts|js)$/.test(n) ? [p] : [];
  });
}

describe('arquitectura · dominio aislado', () => {
  for (const archivo of ADENTRO.flatMap(archivos)) {
    const nombre = relative(process.cwd(), archivo);
    const codigo = readFileSync(archivo, 'utf8');

    it(`${nombre} solo importa del dominio y de los puertos`, () => {
      for (const m of codigo.matchAll(IMPORT)) {
        const ruta = m[1] ?? m[2] ?? '';
        const destino = resolve(dirname(archivo), ruta);
        const relativo = ruta.startsWith('.') && ADENTRO.some((d) => destino.startsWith(d));
        const porAlias = ruta.startsWith('#dominio/') || ruta.startsWith('#puertos/');
        expect(relativo || porAlias, `importa "${ruta}"`).toBe(true);
      }
    });

    it(`${nombre} no usa red ni azar sin semilla`, () => {
      expect(codigo).not.toMatch(PROHIBIDO);
    });
  }

  it('las carpetas del dominio y de los puertos existen', () => {
    for (const d of ADENTRO) expect(statSync(d).isDirectory()).toBe(true);
  });
});
