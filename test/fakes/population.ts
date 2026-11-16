import type { Prior } from '#domain/compatibility.ts';

/**
 * The prior the prototype found on the small MovieLens dataset: pairs agree on 58.5% of the
 * films they both watched, and that is worth 32 films of evidence. The final numbers come
 * from the reference population.
 */
export const PROTOTYPE_PRIOR: Prior = { mean: 0.585, strength: 32 };
