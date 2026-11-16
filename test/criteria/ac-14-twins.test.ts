import { describe, expect, it } from 'vitest';
import { compatibility, evidenceFromFilmsInCommon } from '#domain/compatibility.ts';
import { twins } from '../fakes/histories.ts';
import { PROTOTYPE_PRIOR } from '../fakes/population.ts';

describe('AC-14 · twins', () => {
  it('given two synthetic twin profiles with 200 films, when they are compared, then the lower bound is above 80 %', () => {
    const [a, b] = twins(200);
    const evidence = evidenceFromFilmsInCommon(a, b);
    expect(evidence).toEqual({ agreements: 200, disagreements: 0 });
    const c = compatibility(evidence, PROTOTYPE_PRIOR);
    expect(c.interval.low).toBeGreaterThan(0.8);
    expect(c.estimate).toBeLessThan(1);
  });
});
