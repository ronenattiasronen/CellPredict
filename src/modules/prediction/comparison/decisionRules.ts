// ============================================================
// Decision Rules — 2G, 3G, 4G Cell Reselection Logic
// ============================================================

import type { DecisionResult, ConfidenceLevel, Technology, DecisionDetail } from '../../../models/types.js';
import { classifyMarginConfidence, CELL_RANK_2G } from '../../../constants/decisionThresholds.js';

// --- 2G (GSM) ---

/**
 * 2G Decision: System must be stronger than the 4th strongest cell.
 *
 * @param cellRssValues - Array of RSS values for all cells at the point, sorted strongest-first
 * @param systemRss - System's RSS at the point
 */
export function decision2G(cellRssValues: number[], systemRss: number): DecisionDetail {
  // Use the 4th cell, or the last available if fewer than 4
  const compareIndex = Math.min(CELL_RANK_2G, cellRssValues.length - 1);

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
 */
export function decision3G(
  servingRss: number,
  servingQhyst: number,
  systemRss: number,
  systemQhyst: number,
): DecisionDetail {
  // Condition 1: Power — system > serving + Qhyst
  const powerThreshold = servingRss + servingQhyst;
  const conditionPower = systemRss > powerThreshold;
  const margin = systemRss - powerThreshold;

  // Condition 2: Qhyst — system's Qhyst > serving's Qhyst
  const conditionQhyst = systemQhyst > servingQhyst;

  let result: DecisionResult;
  if (conditionPower && conditionQhyst) {
    result = 'SUCCESS';
  } else if (conditionPower && !conditionQhyst) {
    result = 'PARTIAL';
  } else {
    result = 'FAILURE';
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
 */
export function decision4G(
  servingRsrp: number,
  servingQhyst: number,
  systemRsrp: number,
  systemQhyst: number,
): DecisionDetail {
  const powerThreshold = servingRsrp + servingQhyst;
  const conditionPower = systemRsrp > powerThreshold;
  const margin = systemRsrp - powerThreshold;
  const conditionQhyst = systemQhyst > servingQhyst;

  let result: DecisionResult;
  if (conditionPower && conditionQhyst) {
    result = 'SUCCESS';
  } else if (conditionPower && !conditionQhyst) {
    result = 'PARTIAL';
  } else {
    result = 'FAILURE';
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
 */
export function applyDecisionRule(
  technology: Technology,
  cellRssValues: number[],
  servingRss: number,
  servingQhyst: number,
  systemRss: number,
  systemQhyst: number,
): DecisionDetail {
  switch (technology) {
    case '2G':
      return decision2G(cellRssValues, systemRss);
    case '3G':
      return decision3G(servingRss, servingQhyst, systemRss, systemQhyst);
    case '4G':
      return decision4G(servingRss, servingQhyst, systemRss, systemQhyst);
    default:
      // 5G placeholder — treat like 4G for now
      return decision4G(servingRss, servingQhyst, systemRss, systemQhyst);
  }
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}
