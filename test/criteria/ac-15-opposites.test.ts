import { describe, expect, it } from 'vitest';
import { compatibility, evidenceFromFilmsInCommon } from '#domain/compatibility.ts';
import { opposites } from '../fakes/histories.ts';
import { PROTOTYPE_PRIOR } from '../fakes/population.ts';

describe('AC-15 · opposites', () => {
  it('given two synthetic opposite profiles with 200 films, when they are compared, then the upper bound is below 30 %', () => {
    const [a, b] = opposites(200);
    const evidence = evidenceFromFilmsInCommon(a, b);
    expect(evidence).toEqual({ agreements: 0, disagreements: 200 });
    const c = compatibility(evidence, PROTOTYPE_PRIOR);
    expect(c.interval.high).toBeLessThan(0.3);
    expect(c.estimate).toBeGreaterThan(0);
  });
});
