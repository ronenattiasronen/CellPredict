import { describe, it, expect } from 'vitest';
import { decision2G, decision3G, decision4G } from '../../../../modules/prediction/comparison/decisionRules.js';

describe('decisionRules', () => {
  describe('decision2G', () => {
    it('succeeds when system beats 4th cell', () => {
      const cellRss = [-60, -65, -70, -80]; // sorted strongest-first
      const result = decision2G(cellRss, -75); // system stronger than 4th (-80)
      expect(result.result).toBe('SUCCESS');
      expect(result.margin_db).toBe(5); // -75 - (-80) = 5
    });

    it('fails when system is weaker than 4th cell', () => {
      const cellRss = [-60, -65, -70, -75];
      const result = decision2G(cellRss, -80); // weaker than 4th (-75)
      expect(result.result).toBe('FAILURE');
      expect(result.margin_db).toBe(-5);
    });

    it('classifies high confidence for margin > 10', () => {
      const cellRss = [-60, -65, -70, -90];
      const result = decision2G(cellRss, -75); // margin = 15
      expect(result.result).toBe('SUCCESS');
      expect(result.confidence_margin).toBe('high');
    });

    it('classifies low confidence for small margin', () => {
      const cellRss = [-60, -65, -70, -80];
      const result = decision2G(cellRss, -78); // margin = 2
      expect(result.result).toBe('SUCCESS');
      expect(result.confidence_margin).toBe('low');
    });

    it('handles fewer than 4 cells', () => {
      const cellRss = [-60, -65]; // only 2 cells
      const result = decision2G(cellRss, -62);
      expect(result.result).toBe('SUCCESS'); // compares vs 2nd (last)
      expect(result.margin_db).toBe(3);
    });

    it('handles 1 cell', () => {
      const result = decision2G([-70], -65);
      expect(result.result).toBe('SUCCESS');
    });

    it('handles 0 cells', () => {
      const result = decision2G([], -70);
      expect(result.result).toBe('SUCCESS');
    });
  });

  describe('decision3G', () => {
    it('succeeds when power AND Qhyst conditions met', () => {
      // system (-60) > serving (-70) + Qhyst (4) = -66
      const result = decision3G(-70, 4, -60, 6);
      expect(result.result).toBe('SUCCESS');
      expect(result.conditions.power.met).toBe(true);
      expect(result.conditions.qhyst!.met).toBe(true);
    });

    it('returns PARTIAL when power met but Qhyst not', () => {
      const result = decision3G(-70, 6, -60, 4);
      expect(result.result).toBe('PARTIAL');
      expect(result.conditions.power.met).toBe(true);
      expect(result.conditions.qhyst!.met).toBe(false);
    });

    it('fails when power not met', () => {
      // system (-70) <= serving (-65) + Qhyst (4) = -61
      const result = decision3G(-65, 4, -70, 6);
      expect(result.result).toBe('FAILURE');
      expect(result.conditions.power.met).toBe(false);
    });

    it('computes correct margin', () => {
      const result = decision3G(-70, 4, -60, 6);
      // margin = -60 - (-70 + 4) = -60 - (-66) = 6
      expect(result.margin_db).toBeCloseTo(6, 10);
    });
  });

  describe('decision4G', () => {
    it('succeeds when power AND Qhyst conditions met', () => {
      const result = decision4G(-75, 4, -65, 6);
      expect(result.result).toBe('SUCCESS');
    });

    it('returns PARTIAL when power met but Qhyst not', () => {
      const result = decision4G(-75, 6, -65, 4);
      expect(result.result).toBe('PARTIAL');
    });

    it('fails when power not met', () => {
      const result = decision4G(-65, 4, -75, 6);
      expect(result.result).toBe('FAILURE');
    });

    it('margin is system RSRP minus (serving + Qhyst)', () => {
      const result = decision4G(-80, 4, -70, 8);
      // margin = -70 - (-80 + 4) = -70 - (-76) = 6
      expect(result.margin_db).toBeCloseTo(6, 10);
    });
  });
});
