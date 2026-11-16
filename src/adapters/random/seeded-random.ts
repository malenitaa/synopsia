import type { Random } from '#ports/random.ts';

/** mulberry32 generator: small, fast and repeatable. Not for anything cryptographic. */
export function seededRandom(seed: number): Random {
  let state = seed >>> 0;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/** A different seed on each visit, for what does not need to repeat. */
export function systemSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}
