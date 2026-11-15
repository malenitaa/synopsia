import type { Azar } from '#puertos/azar.ts';

/** Generador mulberry32: chico, rápido y repetible. No sirve para nada criptográfico. */
export function azarConSemilla(semilla: number): Azar {
  let estado = semilla >>> 0;
  return {
    siguiente() {
      estado = (estado + 0x6d2b79f5) >>> 0;
      let t = estado;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/** Semilla distinta en cada visita, para lo que no necesita repetirse. */
export function semillaDelSistema(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}
