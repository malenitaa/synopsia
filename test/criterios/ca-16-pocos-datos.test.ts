import { describe, it } from 'vitest';

describe('CA-16 · pocos datos', () => {
  it.todo(
    'dado un perfil con 5 películas, cuando se compara, entonces el intervalo mide al menos 25 puntos',
  );
  it.todo(
    'dado 5 y 200 películas en común, cuando se comparan, entonces el intervalo con 5 es más ancho',
  );
});
