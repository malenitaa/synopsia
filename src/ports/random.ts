/** Source of randomness. With a seed, the same input always gives the same result. */
export interface Random {
  /** A number in [0, 1). */
  next(): number;
}
