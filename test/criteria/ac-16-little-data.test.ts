import { describe, expect, it } from 'vitest';
import { compatibility, evidenceFromFilmsInCommon } from '#domain/compatibility.ts';
import { twins } from '../fakes/histories.ts';
import { PROTOTYPE_PRIOR } from '../fakes/population.ts';

const width = (films: number) => {
  const [a, b] = twins(films);
  const c = compatibility(evidenceFromFilmsInCommon(a, b), PROTOTYPE_PRIOR);
  return c.interval.high - c.interval.low;
};

describe('AC-16 · little data', () => {
  // With the prototype's prior, worth 32 films. A stronger prior narrows this interval: the
  // threshold is looked at again when the reference population sets the final strength.
  it('given a profile with 5 films, when it is compared, then the interval is at least 25 points wide', () => {
    expect(width(5)).toBeGreaterThanOrEqual(0.25);
  });

  it('given 5 and 200 films in common, when they are compared, then the interval with 5 is wider', () => {
    expect(width(5)).toBeGreaterThan(width(200));
  });

  it('given more and more films in common, when they are compared, then the interval keeps narrowing', () => {
    const widths = [0, 5, 20, 80, 320, 1280].map(width);
    for (let i = 1; i < widths.length; i++) expect(widths[i]).toBeLessThan(widths[i - 1] as number);
  });
});
