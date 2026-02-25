import { describe, it, expect } from 'vitest';
import { sectorGainFactor } from '../../../modules/propagation/sectorGain.js';

describe('sectorGainFactor', () => {
  const beamwidth = 65; // typical sector beamwidth

  it('returns 0 dB when on-axis (bearing equals azimuth)', () => {
    expect(sectorGainFactor(120, 120, beamwidth)).toBe(0);
  });

  it('returns 0 dB when within main lobe', () => {
    // Half beam = 32.5 degrees
    expect(sectorGainFactor(130, 120, beamwidth)).toBe(0); // 10 deg offset
    expect(sectorGainFactor(110, 120, beamwidth)).toBe(0);
    expect(sectorGainFactor(152, 120, beamwidth)).toBe(0); // 32 deg, still in beam
  });

  it('returns 0 dB at exact edge of beam', () => {
    // offset = 32.5 exactly
    expect(sectorGainFactor(152.5, 120, beamwidth)).toBe(0);
  });

  it('returns negative dB outside main lobe', () => {
    // offset = 45 degrees, half_beam = 32.5
    // ratio = 45/32.5 = 1.3846
    // attenuation = -12 * 1.3846^2 = -12 * 1.917 = -23.0
    const gain = sectorGainFactor(165, 120, beamwidth);
    expect(gain).toBeLessThan(0);
    expect(gain).toBeCloseTo(-23.0, 0);
  });

  it('caps at -30 dB', () => {
    // Behind the antenna (180 degree offset)
    const gain = sectorGainFactor(300, 120, beamwidth);
    expect(gain).toBe(-30);
  });

  it('handles 0/360 wrapping correctly', () => {
    // Azimuth = 350, bearing = 10 → offset should be 20 degrees
    const gain = sectorGainFactor(10, 350, beamwidth);
    expect(gain).toBe(0); // 20 < 32.5, within beam
  });

  it('handles wrapping: azimuth=5, bearing=355 → offset=10', () => {
    const gain = sectorGainFactor(355, 5, beamwidth);
    expect(gain).toBe(0); // 10 < 32.5, within beam
  });

  it('handles omni antenna (beamwidth=360)', () => {
    // Everything is within the beam
    expect(sectorGainFactor(0, 0, 360)).toBe(0);
    expect(sectorGainFactor(90, 0, 360)).toBe(0);
    expect(sectorGainFactor(180, 0, 360)).toBe(0);
  });
});
