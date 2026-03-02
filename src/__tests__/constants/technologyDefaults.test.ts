import { describe, it, expect } from 'vitest';
import { TECHNOLOGY_DEFAULTS } from '../../constants/technologyDefaults.js';
import type { Technology } from '../../models/types.js';

describe('TECHNOLOGY_DEFAULTS', () => {
  const ALL_TECHS: Technology[] = ['2G', '3G', '4G', '5G'];

  it('has entries for all four technologies', () => {
    for (const tech of ALL_TECHS) {
      expect(TECHNOLOGY_DEFAULTS[tech]).toBeDefined();
    }
  });

  it('2G does not use Qhyst and has qhyst_db = 0', () => {
    const profile = TECHNOLOGY_DEFAULTS['2G'];
    expect(profile.usesQhyst).toBe(false);
    expect(profile.qhyst_db).toBe(0);
  });

  it('3G, 4G, 5G all use Qhyst', () => {
    expect(TECHNOLOGY_DEFAULTS['3G'].usesQhyst).toBe(true);
    expect(TECHNOLOGY_DEFAULTS['4G'].usesQhyst).toBe(true);
    expect(TECHNOLOGY_DEFAULTS['5G'].usesQhyst).toBe(true);
  });

  it('all technologies have positive frequency values', () => {
    for (const tech of ALL_TECHS) {
      expect(TECHNOLOGY_DEFAULTS[tech].frequency_mhz).toBeGreaterThan(0);
    }
  });

  it('all technologies have positive TX power values', () => {
    for (const tech of ALL_TECHS) {
      expect(TECHNOLOGY_DEFAULTS[tech].tx_power_dbm).toBeGreaterThan(0);
    }
  });

  it('all technologies have positive antenna gain values', () => {
    for (const tech of ALL_TECHS) {
      expect(TECHNOLOGY_DEFAULTS[tech].antenna_gain_dbi).toBeGreaterThan(0);
    }
  });

  it('all technologies have negative qrxlevmin values', () => {
    for (const tech of ALL_TECHS) {
      expect(TECHNOLOGY_DEFAULTS[tech].qrxlevmin_dbm).toBeLessThan(0);
    }
  });

  it('2G defaults to 900 MHz', () => {
    expect(TECHNOLOGY_DEFAULTS['2G'].frequency_mhz).toBe(900);
  });

  it('3G defaults to 2100 MHz', () => {
    expect(TECHNOLOGY_DEFAULTS['3G'].frequency_mhz).toBe(2100);
  });

  it('4G defaults to 1800 MHz', () => {
    expect(TECHNOLOGY_DEFAULTS['4G'].frequency_mhz).toBe(1800);
  });

  it('5G defaults to 3500 MHz', () => {
    expect(TECHNOLOGY_DEFAULTS['5G'].frequency_mhz).toBe(3500);
  });
});
