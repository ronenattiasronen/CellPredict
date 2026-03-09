import { describe, it, expect } from 'vitest';
import {
  decision2G,
  decision3G,
  decision4G,
  applyDecisionRule,
} from '../../../../modules/prediction/comparison/decisionRules.js';
import { DEFAULT_COMPARISON_CONFIG } from '../../../../constants/decisionThresholds.js';
import type { ComparisonConfig } from '../../../../models/types.js';

describe('comparisonConfig — configurable decision rules', () => {
  // ---- 2G with custom cell rank ----

  describe('decision2G with custom cellRankIndex', () => {
    const cellRss = [-60, -65, -70, -80, -90]; // 5 cells, sorted strongest-first

    it('succeeds when system beats 2nd cell (cellRankIndex=1)', () => {
      // Compare against 2nd strongest cell at index 1 (-65)
      const result = decision2G(cellRss, -62, 1);
      expect(result.result).toBe('SUCCESS');
      expect(result.margin_db).toBe(3); // -62 - (-65) = 3
    });

    it('fails when system is weaker than 2nd cell (cellRankIndex=1)', () => {
      const result = decision2G(cellRss, -68, 1);
      expect(result.result).toBe('FAILURE');
      expect(result.margin_db).toBe(-3); // -68 - (-65) = -3
    });

    it('succeeds when system beats 1st (strongest) cell (cellRankIndex=0)', () => {
      // Compare against strongest cell at index 0 (-60)
      const result = decision2G(cellRss, -55, 0);
      expect(result.result).toBe('SUCCESS');
      expect(result.margin_db).toBe(5); // -55 - (-60) = 5
    });

    it('fails when system is weaker than 1st cell (cellRankIndex=0)', () => {
      const result = decision2G(cellRss, -65, 0);
      expect(result.result).toBe('FAILURE');
      expect(result.margin_db).toBe(-5); // -65 - (-60) = -5
    });

    it('falls back to last cell when rankIndex exceeds array length', () => {
      const twoCells = [-60, -70];
      // Rank index 3 but only 2 cells; should compare against last (index 1 = -70)
      const result = decision2G(twoCells, -65, 3);
      expect(result.result).toBe('SUCCESS');
      expect(result.margin_db).toBe(5); // -65 - (-70) = 5
    });
  });

  // ---- 3G with configurable conditions ----

  describe('decision3G with configurable conditions', () => {
    // Base scenario: serving=-70, Qhyst=4, system=-60, systemQhyst=6
    // Power threshold = -70 + 4 = -66; system (-60) > -66 => power MET
    // Qhyst: 6 > 4 => Qhyst MET

    it('only power condition required — SUCCESS when power met (Qhyst ignored)', () => {
      // Power met, Qhyst NOT met (system Qhyst 2 < serving Qhyst 4)
      const result = decision3G(-70, 4, -60, 2, true, false);
      expect(result.result).toBe('SUCCESS');
      expect(result.conditions.power.met).toBe(true);
      expect(result.conditions.qhyst!.met).toBe(false);
    });

    it('only power condition required — FAILURE when power not met', () => {
      // system (-75) <= serving (-70) + Qhyst (4) = -66; power NOT met
      const result = decision3G(-70, 4, -75, 8, true, false);
      expect(result.result).toBe('FAILURE');
      expect(result.conditions.power.met).toBe(false);
    });

    it('only Qhyst condition required — SUCCESS when Qhyst met (power ignored)', () => {
      // Power NOT met: system (-75) <= -66
      // Qhyst MET: system (6) > serving (4)
      const result = decision3G(-70, 4, -75, 6, false, true);
      expect(result.result).toBe('SUCCESS');
      expect(result.conditions.power.met).toBe(false);
      expect(result.conditions.qhyst!.met).toBe(true);
    });

    it('only Qhyst condition required — FAILURE when Qhyst not met', () => {
      // Qhyst NOT met: system (2) <= serving (4)
      const result = decision3G(-70, 4, -60, 2, false, true);
      expect(result.result).toBe('FAILURE');
      expect(result.conditions.qhyst!.met).toBe(false);
    });

    it('neither condition required — SUCCESS when either met', () => {
      // Power met, Qhyst not met
      const result = decision3G(-70, 4, -60, 2, false, false);
      expect(result.result).toBe('SUCCESS');
    });

    it('neither condition required — SUCCESS when only Qhyst met', () => {
      // Power NOT met, Qhyst MET
      const result = decision3G(-70, 4, -75, 6, false, false);
      expect(result.result).toBe('SUCCESS');
    });

    it('neither condition required — FAILURE when neither met', () => {
      // Power NOT met: system (-75) <= -66
      // Qhyst NOT met: system (2) <= serving (4)
      const result = decision3G(-70, 4, -75, 2, false, false);
      expect(result.result).toBe('FAILURE');
    });
  });

  // ---- 4G with configurable conditions ----

  describe('decision4G with configurable conditions', () => {
    // Base scenario: serving=-80, Qhyst=4, system=-70, systemQhyst=6
    // Power threshold = -80 + 4 = -76; system (-70) > -76 => power MET
    // Qhyst: 6 > 4 => Qhyst MET

    it('neither condition required — SUCCESS when either condition met', () => {
      // Power met, Qhyst not met
      const result = decision4G(-80, 4, -70, 2, false, false);
      expect(result.result).toBe('SUCCESS');
    });

    it('neither condition required — FAILURE when neither met', () => {
      // Power NOT met: system (-85) <= -76
      // Qhyst NOT met: system (2) <= serving (4)
      const result = decision4G(-80, 4, -85, 2, false, false);
      expect(result.result).toBe('FAILURE');
    });

    it('only power required — SUCCESS when power met', () => {
      const result = decision4G(-80, 4, -70, 2, true, false);
      expect(result.result).toBe('SUCCESS');
      expect(result.conditions.power.met).toBe(true);
    });

    it('only Qhyst required — SUCCESS when Qhyst met', () => {
      const result = decision4G(-80, 4, -85, 6, false, true);
      expect(result.result).toBe('SUCCESS');
      expect(result.conditions.qhyst!.met).toBe(true);
    });
  });

  // ---- applyDecisionRule with ComparisonConfig ----

  describe('applyDecisionRule with ComparisonConfig', () => {
    const cellRss = [-60, -65, -70, -80, -90];
    const servingRss = -70;
    const servingQhyst = 4;
    const systemRss = -60;
    const systemQhyst = 6;

    it('routes 2G with custom cellRank via config', () => {
      const config: ComparisonConfig = {
        cellRank2G: 2, // compare against 2nd cell (1-indexed)
        requirePowerCondition: true,
        requireQhystCondition: true,
      };
      const result = applyDecisionRule(
        '2G', cellRss, servingRss, servingQhyst, systemRss, systemQhyst, config,
      );
      // 2G compares system (-60) vs 2nd cell (-65), margin = 5
      expect(result.result).toBe('SUCCESS');
      expect(result.margin_db).toBe(5);
      expect(result.technology).toBe('2G');
    });

    it('routes 3G with power-only config', () => {
      const config: ComparisonConfig = {
        cellRank2G: 4,
        requirePowerCondition: true,
        requireQhystCondition: false,
      };
      // system Qhyst < serving Qhyst, but only power required
      const result = applyDecisionRule(
        '3G', cellRss, -70, 4, -60, 2, config,
      );
      expect(result.result).toBe('SUCCESS');
      expect(result.technology).toBe('3G');
    });

    it('routes 4G with Qhyst-only config', () => {
      const config: ComparisonConfig = {
        cellRank2G: 4,
        requirePowerCondition: false,
        requireQhystCondition: true,
      };
      // Power NOT met (system -85 <= -76), but Qhyst met (6 > 4)
      const result = applyDecisionRule(
        '4G', cellRss, -80, 4, -85, 6, config,
      );
      expect(result.result).toBe('SUCCESS');
      expect(result.technology).toBe('4G');
    });
  });

  // ---- Backward compatibility ----

  describe('default config backward compatibility', () => {
    it('default config produces same 2G result as no config', () => {
      const cellRss = [-60, -65, -70, -80];
      const systemRss = -75;

      const withConfig = applyDecisionRule(
        '2G', cellRss, -70, 4, systemRss, 6, DEFAULT_COMPARISON_CONFIG,
      );
      const withoutConfig = applyDecisionRule(
        '2G', cellRss, -70, 4, systemRss, 6, undefined,
      );

      expect(withConfig.result).toBe(withoutConfig.result);
      expect(withConfig.margin_db).toBe(withoutConfig.margin_db);
      expect(withConfig.confidence_margin).toBe(withoutConfig.confidence_margin);
    });

    it('default config produces same 3G result as no config', () => {
      const result1 = applyDecisionRule(
        '3G', [], -70, 4, -60, 6, DEFAULT_COMPARISON_CONFIG,
      );
      const result2 = applyDecisionRule(
        '3G', [], -70, 4, -60, 6, undefined,
      );

      expect(result1.result).toBe(result2.result);
      expect(result1.margin_db).toBe(result2.margin_db);
      expect(result1.conditions.power.met).toBe(result2.conditions.power.met);
      expect(result1.conditions.qhyst!.met).toBe(result2.conditions.qhyst!.met);
    });

    it('default config produces same 4G result as no config', () => {
      const result1 = applyDecisionRule(
        '4G', [], -80, 4, -70, 6, DEFAULT_COMPARISON_CONFIG,
      );
      const result2 = applyDecisionRule(
        '4G', [], -80, 4, -70, 6, undefined,
      );

      expect(result1.result).toBe(result2.result);
      expect(result1.margin_db).toBe(result2.margin_db);
      expect(result1.conditions.power.met).toBe(result2.conditions.power.met);
      expect(result1.conditions.qhyst!.met).toBe(result2.conditions.qhyst!.met);
    });
  });
});
