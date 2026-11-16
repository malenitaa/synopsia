// Quantiles of a Beta distribution, by integrating its density. No sampling, so the same
// input always gives the same answer.

const CELLS = 4000;
const WIDTHS = 12;

/** The value below which a Beta(a, b) has probability `p`. Meant for a and b of 1 or more. */
export function betaQuantile(a: number, b: number, p: number): number {
  if (!(a > 0 && b > 0)) throw new RangeError('a Beta needs positive parameters');
  // Nearly all of the mass is within a few deviations of the mean. Integrating only there
  // keeps the precision when the distribution is very narrow.
  const mean = a / (a + b);
  const deviation = Math.sqrt((a * b) / ((a + b) ** 2 * (a + b + 1)));
  const from = Math.max(0, mean - WIDTHS * deviation);
  const to = Math.min(1, mean + WIDTHS * deviation);
  const step = (to - from) / CELLS;

  const density = new Float64Array(CELLS);
  let highest = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < CELLS; i++) {
    const x = from + (i + 0.5) * step;
    density[i] = (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x);
    if ((density[i] as number) > highest) highest = density[i] as number;
  }
  let total = 0;
  for (let i = 0; i < CELLS; i++) {
    density[i] = Math.exp((density[i] as number) - highest);
    total += density[i] as number;
  }

  let below = 0;
  for (let i = 0; i < CELLS; i++) {
    const share = (density[i] as number) / total;
    // The quantile falls inside this cell: place it by how much of the cell is needed.
    if (below + share >= p) return from + (i + (p - below) / share) * step;
    below += share;
  }
  return to;
}
