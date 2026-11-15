import { describe, it } from 'vitest';

describe('CA-32 · reglas duras de diseño', () => {
  it.todo(
    'dado el código de la interfaz, cuando se revisa, entonces no hay Inter, Geist ni Space Grotesk',
  );
  it.todo('dado el código de la interfaz, cuando se revisa, entonces no hay imports de Lucide');
  it.todo(
    'dado los textos de la interfaz, cuando se revisan, entonces no hay emojis ni rayas largas',
  );
});
