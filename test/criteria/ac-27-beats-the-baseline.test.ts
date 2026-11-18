import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ValidationReport } from '#adapters/movielens/population.ts';

// Written by `npm run population` from MovieLens 32M, which is not in the repo or in CI: there
// these tests are skipped, and they run where the dataset was built.
const FILE = 'data/population/validation.json';
const report: ValidationReport | null = existsSync(FILE)
  ? JSON.parse(readFileSync(FILE, 'utf8'))
  : null;

describe.skipIf(report === null)('AC-27 · beats the baseline', () => {
  it('given MovieLens profiles with 20 % hidden, when the model predicts, then its RMSE is lower than that of the person mean and of the film mean', () => {
    if (!report) return;
    const { test, baselines } = report.ratings;
    expect(test.ratings).toBeGreaterThan(10_000);
    expect(test.rmse).toBeLessThan(baselines.personMean);
    expect(test.rmse).toBeLessThan(baselines.film);
  });

  it('given the same hidden ratings, when the model predicts, then its 90% interval holds between 85% and 95% of them', () => {
    if (!report) return;
    expect(report.ratings.test.inside).toBeGreaterThan(0.85);
    expect(report.ratings.test.inside).toBeLessThan(0.95);
  });
});
