import { describe, it, expect } from 'vitest';
import { scoreConfidence } from '../../../modules/confidence/confidenceScorer.js';
import type { ConfidenceCheck } from '../../../models/types.js';

describe('scoreConfidence', () => {
  it('returns high when no checks (all parameters valid)', () => {
    const result = scoreConfidence([]);
    expect(result.overall).toBe('high');
    expect(result.checks).toHaveLength(0);
  });

  it('returns medium when worst check is medium', () => {
    const checks: ConfidenceCheck[] = [
      {
        parameter: 'hb',
        value: 25,
        valid_range: { min: 30, max: 200 },
        level: 'medium',
        message: 'test',
      },
    ];
    const result = scoreConfidence(checks);
    expect(result.overall).toBe('medium');
  });

  it('returns low when any check is low', () => {
    const checks: ConfidenceCheck[] = [
      {
        parameter: 'hb',
        value: 25,
        valid_range: { min: 30, max: 200 },
        level: 'medium',
        message: 'test',
      },
      {
        parameter: 'd',
        value: 0.1,
        valid_range: { min: 1, max: 20 },
        level: 'low',
        message: 'test',
      },
    ];
    const result = scoreConfidence(checks);
    expect(result.overall).toBe('low');
  });

  it('preserves all checks in the summary', () => {
    const checks: ConfidenceCheck[] = [
      {
        parameter: 'hb',
        value: 5,
        valid_range: { min: 30, max: 200 },
        level: 'low',
        message: 'test1',
      },
      {
        parameter: 'f',
        value: 2600,
        valid_range: { min: 150, max: 2000 },
        level: 'medium',
        message: 'test2',
      },
    ];
    const result = scoreConfidence(checks);
    expect(result.checks).toHaveLength(2);
    expect(result.overall).toBe('low');
  });
});
