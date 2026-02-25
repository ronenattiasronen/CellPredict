import { describe, it, expect } from 'vitest';
import { applyMorphologyCorrection } from '../../../modules/propagation/morphologyCorrection.js';

describe('applyMorphologyCorrection', () => {
  const baselinePL = 130; // dB (typical urban path loss)

  it('returns unchanged for dense_urban', () => {
    expect(applyMorphologyCorrection(baselinePL, 900, 'dense_urban')).toBe(baselinePL);
  });

  it('returns unchanged for urban', () => {
    expect(applyMorphologyCorrection(baselinePL, 900, 'urban')).toBe(baselinePL);
  });

  it('reduces path loss for suburban', () => {
    // PL_suburban = PL_urban - 2*(log10(900/28))^2 - 5.4
    // = 130 - 2*(log10(32.14))^2 - 5.4
    // = 130 - 2*(1.5072)^2 - 5.4
    // = 130 - 2*2.2717 - 5.4
    // = 130 - 4.5434 - 5.4
    // = 120.06
    const result = applyMorphologyCorrection(baselinePL, 900, 'suburban');
    expect(result).toBeLessThan(baselinePL);
    expect(result).toBeCloseTo(120.06, 0);
  });

  it('reduces path loss for rural', () => {
    // PL_rural = PL_urban - 4.78*(log10(900))^2 + 18.33*log10(900) - 40.94
    // = 130 - 4.78*(2.9542)^2 + 18.33*2.9542 - 40.94
    // = 130 - 4.78*8.7273 + 54.15 - 40.94
    // = 130 - 41.72 + 54.15 - 40.94
    // = 101.49
    const result = applyMorphologyCorrection(baselinePL, 900, 'rural');
    expect(result).toBeLessThan(baselinePL);
    expect(result).toBeCloseTo(101.49, 0);
  });

  it('suburban correction is less than rural correction', () => {
    const suburban = applyMorphologyCorrection(baselinePL, 900, 'suburban');
    const rural = applyMorphologyCorrection(baselinePL, 900, 'rural');
    // Rural has more reduction (lower PL) than suburban
    expect(rural).toBeLessThan(suburban);
  });

  it('varies with frequency', () => {
    const sub900 = applyMorphologyCorrection(baselinePL, 900, 'suburban');
    const sub1800 = applyMorphologyCorrection(baselinePL, 1800, 'suburban');
    expect(sub900).not.toBeCloseTo(sub1800, 0);
  });
});
