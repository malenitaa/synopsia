import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, type Request, test } from '@playwright/test';
import { zipSync } from 'fflate';

const FIXTURE = 'test/fixtures/letterboxd';

function zipDelFixture(): Buffer {
  const archivos: Record<string, Uint8Array> = {};
  const recorrer = (dir: string) => {
    for (const nombre of readdirSync(dir)) {
      const ruta = join(dir, nombre);
      if (statSync(ruta).isDirectory()) recorrer(ruta);
      else archivos[relative(FIXTURE, ruta)] = new Uint8Array(readFileSync(ruta));
    }
  };
  recorrer(FIXTURE);
  return Buffer.from(zipSync(archivos));
}

test.describe('CA-01 · soltar el export', () => {
  test('dado un zip sintético de Letterboxd, cuando se suelta en la página, entonces se ven las películas leídas y ningún pedido lleva el archivo', async ({
    page,
  }) => {
    await page.goto('/importar');
    const pedidos: Request[] = [];
    page.on('request', (r) => pedidos.push(r));

    await page.locator('input[accept^=".zip"]').setInputFiles({
      name: 'letterboxd-alguien-2026-01-01-00-00-utc.zip',
      mimeType: 'application/zip',
      buffer: zipDelFixture(),
    });

    const resumen = page.getByTestId('resumen');
    // Entre cada dt y su dd el navegador deja espacios: se compara normalizándolos.
    await expect(resumen).toHaveText(
      /Vistas\s*8\s*Con puntaje\s*6\s*Con like\s*3\s*Revistas\s*1\s*En la watchlist\s*3/,
    );

    for (const p of pedidos) {
      expect(p.method(), p.url()).toBe('GET');
      expect(p.postData(), p.url()).toBeNull();
      expect(decodeURIComponent(p.url())).not.toContain('faro');
    }
  });
});
