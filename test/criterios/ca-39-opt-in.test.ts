import { describe, it } from 'vitest';

describe('CA-39 · opt-in', () => {
  it.todo(
    'dado una persona sin consentimiento, cuando termina una comparación, entonces no se guardó nada',
  );
  it.todo(
    'dado una persona con consentimiento, cuando se guarda, entonces solo hay perfil resumido, usuario y contacto, sin lista de películas',
  );
});
