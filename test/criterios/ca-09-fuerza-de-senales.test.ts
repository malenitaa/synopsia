import { describe, it } from 'vitest';

describe('CA-09 · fuerza de las señales', () => {
  it.todo(
    'dado una película con like y sin puntaje, cuando se arma el perfil, entonces cuenta como positivo fuerte',
  );
  it.todo('dado una revista, cuando se arma el perfil, entonces cuenta como positivo fuerte');
  it.todo(
    'dado una vista sin puntaje ni like, cuando se arma el perfil, entonces cuenta como positivo débil',
  );
  it.todo(
    'dado películas en la watchlist de las dos, cuando se comparan, entonces no mueven la compatibilidad',
  );
});
