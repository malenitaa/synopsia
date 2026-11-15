import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// El dominio se prueba sin red y sin frameworks: no importa nada fuera de src/dominio/
// y no usa ni red ni azar sin semilla.
const DOMINIO = resolve('src/dominio');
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
  for (const archivo of archivos(DOMINIO)) {
    const nombre = relative(process.cwd(), archivo);
    const codigo = readFileSync(archivo, 'utf8');

    it(`${nombre} solo importa del dominio`, () => {
      for (const m of codigo.matchAll(IMPORT)) {
        const ruta = m[1] ?? m[2] ?? '';
        const destino = resolve(dirname(archivo), ruta);
        const adentro = ruta.startsWith('.') && destino.startsWith(DOMINIO);
        expect(adentro || ruta.startsWith('#dominio/'), `importa "${ruta}"`).toBe(true);
      }
    });

    it(`${nombre} no usa red ni azar sin semilla`, () => {
      expect(codigo).not.toMatch(PROHIBIDO);
    });
  }

  it('la carpeta del dominio existe', () => {
    expect(statSync(DOMINIO).isDirectory()).toBe(true);
  });
});
