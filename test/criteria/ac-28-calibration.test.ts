import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ValidationReport } from '#adapters/movielens/population.ts';

// Written by `npm run population` from MovieLens 32M, which is not in the repo or in CI: there
// these tests are skipped, and they run where the dataset was built.
const FILE = 'data/population/validation.json';
const report: ValidationReport | null = existsSync(FILE)
  ? JSON.parse(readFileSync(FILE, 'utf8'))
  : null;

describe.skipIf(report === null)('AC-28 · calibration', () => {
  it('given MovieLens pairs grouped by predicted compatibility, when the hit rate is measured, then the calibration error is 5 points or less', () => {
    if (!report) return;
    const { calibration, calibrationError, hidden } = report.pairs;
    expect(hidden).toBeGreaterThan(10_000);
    expect(calibrationError).toBeLessThanOrEqual(0.05);
    // Every group with a fair share of the hidden films is within 5 points too.
    const total = calibration.reduce((sum, bin) => sum + bin.weight, 0);
    for (const bin of calibration.filter((b) => b.weight > 0.01 * total)) {
      expect(Math.abs(bin.said - bin.happened)).toBeLessThanOrEqual(0.05);
    }
  });

  it('given the same pairs, when the model predicts each hidden film, then it does better than always the base rate', () => {
    if (!report) return;
    expect(report.pairs.brier).toBeLessThan(report.pairs.baseBrier);
  });
});
