// ============================================================
// Technology-Specific Default Parameters
// ============================================================

import type { Technology } from '../models/types.js';

export interface TechnologyProfile {
  frequency_mhz: number;
  tx_power_dbm: number;
  antenna_gain_dbi: number;
  qhyst_db: number;
  qrxlevmin_dbm: number;
  /** Whether Qhyst is used in the decision logic for this technology.
   *  2G (GSM) uses C1 criterion (power only), so Qhyst is irrelevant. */
  usesQhyst: boolean;
}

export const TECHNOLOGY_DEFAULTS: Record<Technology, TechnologyProfile> = {
  '2G': {
    frequency_mhz: 900,
    tx_power_dbm: 43,
    antenna_gain_dbi: 17,
    qhyst_db: 0,
    qrxlevmin_dbm: -115,
    usesQhyst: false,
  },
  '3G': {
    frequency_mhz: 2100,
    tx_power_dbm: 43,
    antenna_gain_dbi: 17,
    qhyst_db: 4,
    qrxlevmin_dbm: -115,
    usesQhyst: true,
  },
  '4G': {
    frequency_mhz: 1800,
    tx_power_dbm: 43,
    antenna_gain_dbi: 17,
    qhyst_db: 4,
    qrxlevmin_dbm: -120,
    usesQhyst: true,
  },
  '5G': {
    frequency_mhz: 3500,
    tx_power_dbm: 46,
    antenna_gain_dbi: 18,
    qhyst_db: 4,
    qrxlevmin_dbm: -120,
    usesQhyst: true,
  },
};
