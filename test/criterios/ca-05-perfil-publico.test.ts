import { describe, it } from 'vitest';

describe('CA-05 · perfil público de Letterboxd', () => {
  it.todo(
    'dado un usuario público, cuando se pide dos veces su perfil, entonces el segundo pedido sale del caché',
  );
  it.todo(
    'dado un perfil que no se puede leer, cuando falla, entonces el error ofrece subir el export',
  );
});
