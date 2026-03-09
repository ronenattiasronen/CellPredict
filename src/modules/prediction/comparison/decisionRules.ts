// ============================================================
// Decision Rules — 2G, 3G, 4G Cell Reselection Logic
// ============================================================

import type { DecisionResult, ConfidenceLevel, Technology, DecisionDetail, ComparisonConfig } from '../../../models/types.js';
import { classifyMarginConfidence, CELL_RANK_2G } from '../../../constants/decisionThresholds.js';

// --- 2G (GSM) ---

/**
 * 2G Decision: System must be stronger than the Nth strongest cell.
 *
 * @param cellRssValues - Array of RSS values for all cells at the point, sorted strongest-first
 * @param systemRss - System's RSS at the point
 * @param cellRankIndex - 0-indexed cell rank to compare against. Defaults to CELL_RANK_2G (3, i.e. 4th cell).
 */
export function decision2G(cellRssValues: number[], systemRss: number, cellRankIndex?: number): DecisionDetail {
  // Use the configured rank, or the last available if fewer cells exist
  const rankIdx = cellRankIndex ?? CELL_RANK_2G;
  const compareIndex = Math.min(rankIdx, cellRssValues.length - 1);

  if (compareIndex < 0) {
    // No cells at all
    return {
      result: 'SUCCESS',
      margin_db: Infinity,
      confidence_margin: 'high',
      conditions: {
        power: { met: true, description: 'No competing cells' },
      },
      technology: '2G',
    };
  }

  const compareRss = cellRssValues[compareIndex];
  const margin = systemRss - compareRss;

  const result: DecisionResult = margin > 0 ? 'SUCCESS' : 'FAILURE';
  const confidence_margin: ConfidenceLevel = margin > 0
    ? classifyMarginConfidence(margin)
    : 'low';

  return {
    result,
    margin_db: margin,
    confidence_margin,
    conditions: {
      power: {
        met: margin > 0,
        description: `System RSS (${systemRss.toFixed(1)} dBm) ${margin > 0 ? '>' : '<='} ${compareIndex + 1}${ordinal(compareIndex + 1)} cell RSS (${compareRss.toFixed(1)} dBm)`,
      },
    },
    technology: '2G',
  };
}

// --- 3G (UMTS/WCDMA) ---

/**
 * 3G Decision: System must overcome serving cell + Qhyst, AND have higher Qhyst.
 *
 * @param requirePower - Whether the power condition is required for SUCCESS (default true)
 * @param requireQhyst - Whether the Qhyst condition is required for SUCCESS (default true)
 */
export function decision3G(
  servingRss: number,
  servingQhyst: number,
  systemRss: number,
  systemQhyst: number,
  requirePower: boolean = true,
  requireQhyst: boolean = true,
): DecisionDetail {
  // Condition 1: Power — system > serving + Qhyst
  const powerThreshold = servingRss + servingQhyst;
  const conditionPower = systemRss > powerThreshold;
  const margin = systemRss - powerThreshold;

  // Condition 2: Qhyst — system's Qhyst > serving's Qhyst
  const conditionQhyst = systemQhyst > servingQhyst;

  let result: DecisionResult;

  if (requirePower && requireQhyst) {
    // Both required (default): SUCCESS needs both, PARTIAL if power met but not Qhyst
    if (conditionPower && conditionQhyst) {
      result = 'SUCCESS';
    } else if (conditionPower && !conditionQhyst) {
      result = 'PARTIAL';
    } else {
      result = 'FAILURE';
    }
  } else if (requirePower && !requireQhyst) {
    // Only power required: SUCCESS if power met (ignore Qhyst)
    result = conditionPower ? 'SUCCESS' : 'FAILURE';
  } else if (!requirePower && requireQhyst) {
    // Only Qhyst required: SUCCESS if Qhyst met (ignore power)
    result = conditionQhyst ? 'SUCCESS' : 'FAILURE';
  } else {
    // Neither required: SUCCESS if either condition met
    result = (conditionPower || conditionQhyst) ? 'SUCCESS' : 'FAILURE';
  }

  return {
    result,
    margin_db: margin,
    confidence_margin: margin > 0 ? classifyMarginConfidence(margin) : 'low',
    conditions: {
      power: {
        met: conditionPower,
        description: `System RSS (${systemRss.toFixed(1)}) ${conditionPower ? '>' : '<='} Serving RSS + Qhyst (${servingRss.toFixed(1)} + ${servingQhyst} = ${powerThreshold.toFixed(1)})`,
      },
      qhyst: {
        met: conditionQhyst,
        description: `System Qhyst (${systemQhyst}) ${conditionQhyst ? '>' : '<='} Serving Qhyst (${servingQhyst})`,
      },
    },
    technology: '3G',
  };
}

// --- 4G (LTE) ---

/**
 * 4G Decision: Same structure as 3G but using RSRP terminology.
 *
 * @param requirePower - Whether the power condition is required for SUCCESS (default true)
 * @param requireQhyst - Whether the Qhyst condition is required for SUCCESS (default true)
 */
export function decision4G(
  servingRsrp: number,
  servingQhyst: number,
  systemRsrp: number,
  systemQhyst: number,
  requirePower: boolean = true,
  requireQhyst: boolean = true,
): DecisionDetail {
  const powerThreshold = servingRsrp + servingQhyst;
  const conditionPower = systemRsrp > powerThreshold;
  const margin = systemRsrp - powerThreshold;
  const conditionQhyst = systemQhyst > servingQhyst;

  let result: DecisionResult;

  if (requirePower && requireQhyst) {
    // Both required (default): SUCCESS needs both, PARTIAL if power met but not Qhyst
    if (conditionPower && conditionQhyst) {
      result = 'SUCCESS';
    } else if (conditionPower && !conditionQhyst) {
      result = 'PARTIAL';
    } else {
      result = 'FAILURE';
    }
  } else if (requirePower && !requireQhyst) {
    // Only power required: SUCCESS if power met (ignore Qhyst)
    result = conditionPower ? 'SUCCESS' : 'FAILURE';
  } else if (!requirePower && requireQhyst) {
    // Only Qhyst required: SUCCESS if Qhyst met (ignore power)
    result = conditionQhyst ? 'SUCCESS' : 'FAILURE';
  } else {
    // Neither required: SUCCESS if either condition met
    result = (conditionPower || conditionQhyst) ? 'SUCCESS' : 'FAILURE';
  }

  return {
    result,
    margin_db: margin,
    confidence_margin: margin > 0 ? classifyMarginConfidence(margin) : 'low',
    conditions: {
      power: {
        met: conditionPower,
        description: `System RSRP (${systemRsrp.toFixed(1)}) ${conditionPower ? '>' : '<='} Serving RSRP + Qhyst (${servingRsrp.toFixed(1)} + ${servingQhyst} = ${powerThreshold.toFixed(1)})`,
      },
      qhyst: {
        met: conditionQhyst,
        description: `System Qhyst (${systemQhyst}) ${conditionQhyst ? '>' : '<='} Serving Qhyst (${servingQhyst})`,
      },
    },
    technology: '4G',
  };
}

/**
 * Route to the correct decision function based on technology.
 *
 * @param config - Optional comparison configuration to override default decision rules
 */
export function applyDecisionRule(
  technology: Technology,
  cellRssValues: number[],
  servingRss: number,
  servingQhyst: number,
  systemRss: number,
  systemQhyst: number,
  config?: ComparisonConfig,
): DecisionDetail {
  // Extract config values (undefined falls back to function defaults)
  const cellRankIndex = config ? config.cellRank2G - 1 : undefined; // convert 1-indexed to 0-indexed
  const requirePower = config?.requirePowerCondition;
  const requireQhyst = config?.requireQhystCondition;

  switch (technology) {
    case '2G':
      return decision2G(cellRssValues, systemRss, cellRankIndex);
    case '3G':
      return decision3G(servingRss, servingQhyst, systemRss, systemQhyst, requirePower, requireQhyst);
    case '4G':
      return decision4G(servingRss, servingQhyst, systemRss, systemQhyst, requirePower, requireQhyst);
    default:
      // 5G placeholder — treat like 4G for now
      return decision4G(servingRss, servingQhyst, systemRss, systemQhyst, requirePower, requireQhyst);
  }
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}
