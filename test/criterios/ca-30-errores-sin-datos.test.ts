import { describe, it } from 'vitest';

describe('CA-30 · errores sin datos', () => {
  it.todo(
    'dado un error de importación o de catálogo, cuando se arma el evento de monitoreo, entonces no lleva títulos, usuarios, puntajes ni contenido de archivos',
  );
});
