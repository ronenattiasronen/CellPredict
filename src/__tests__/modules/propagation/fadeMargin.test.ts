import { describe, it, expect } from 'vitest';
import { getFadeMargin, applyFadeMargin } from '../../../modules/propagation/fadeMargin.js';

describe('fadeMargin', () => {
  describe('getFadeMargin', () => {
    it('returns 0 dB for 50% reliability', () => {
      expect(getFadeMargin(50)).toBe(0);
    });

    it('returns 5 dB for 75% reliability', () => {
      expect(getFadeMargin(75)).toBe(5);
    });

    it('returns 8 dB for 90% reliability (default)', () => {
      expect(getFadeMargin(90)).toBe(8);
    });

    it('returns 12 dB for 95% reliability', () => {
      expect(getFadeMargin(95)).toBe(12);
    });

    it('returns 16 dB for 99% reliability', () => {
      expect(getFadeMargin(99)).toBe(16);
    });
  });

  describe('applyFadeMargin', () => {
    it('returns RSS unchanged at 50% (no margin)', () => {
      expect(applyFadeMargin(-70, 50)).toBe(-70);
    });

    it('subtracts 8 dB at 90% reliability', () => {
      expect(applyFadeMargin(-70, 90)).toBe(-78);
    });

    it('subtracts 16 dB at 99% reliability', () => {
      expect(applyFadeMargin(-70, 99)).toBe(-86);
    });

    it('makes RSS more negative (weaker signal)', () => {
      const before = -60;
      const after = applyFadeMargin(before, 95);
      expect(after).toBeLessThan(before);
      expect(after).toBe(-72); // -60 - 12
    });
  });
});
