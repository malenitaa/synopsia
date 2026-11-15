import { describe, expect, it } from 'vitest';
import { azarConSemilla } from '#adaptadores/azar/azar-con-semilla.ts';
import { tirarDado } from '#dominio/dado.ts';
import type { Pelicula } from '#dominio/historial.ts';
import { mensajeDelDado } from '#interfaz/mensajes-dado.ts';

const WATCHLIST: Pelicula[] = [
  { titulo: 'Mañana será otro año', anio: 2025 },
  { titulo: 'Ruta 40, ida y vuelta', anio: 2020 },
  { titulo: 'Los otros de enfrente', anio: 1999 },
  { titulo: 'Sin estrenar', anio: null },
];

describe('CA-43 · Random Movie Picker', () => {
  it('dado una watchlist importada, cuando se tira el dado, entonces sale una película de la watchlist', () => {
    const azar = azarConSemilla(7);
    const salieron = new Set<Pelicula>();
    for (let i = 0; i < 200; i++) {
      const r = tirarDado(WATCHLIST, azar);
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(WATCHLIST).toContain(r.valor);
        salieron.add(r.valor);
      }
    }
    // Con 200 tiradas sobre 4 películas, todas tienen que salir alguna vez.
    expect(salieron.size).toBe(WATCHLIST.length);
  });

  it('dado la misma watchlist y la misma semilla, cuando se tira dos veces, entonces sale la misma película', () => {
    const tiradas = (semilla: number) => {
      const azar = azarConSemilla(semilla);
      return Array.from({ length: 20 }, () => tirarDado(WATCHLIST, azar));
    };
    expect(tiradas(42)).toEqual(tiradas(42));
    expect(tiradas(42)).not.toEqual(tiradas(43));
  });

  it('dado una watchlist vacía, cuando se tira el dado, entonces la página explica cómo cargarla', () => {
    const r = tirarDado([], azarConSemilla(1));
    expect(r).toEqual({ ok: false, error: { tipo: 'watchlist-vacia' } });
    if (r.ok) return;
    const mensaje = mensajeDelDado(r.error);
    expect(mensaje).toContain('watchlist');
    expect(mensaje).toContain('Letterboxd');
    expect(mensaje).toContain('export');
  });
});
