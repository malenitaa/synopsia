import { describe, it } from 'vitest';

describe('CA-29 · servidor sin estado', () => {
  it.todo(
    'dado una comparación completa, cuando termina, entonces el servidor no escribió títulos, puntajes ni usuarios a disco ni a logs',
  );
  it.todo(
    'dado los endpoints del servidor, cuando reciben un pedido con puntajes, entonces lo rechazan',
  );
});
