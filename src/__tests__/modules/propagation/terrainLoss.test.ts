import { describe, it, expect } from 'vitest';
import {
  calculateTerrainLoss,
  sampleElevationProfile,
  calculateFresnelNu,
  knifeEdgeLoss,
  losHeightAtDistance,
} from '../../../modules/propagation/terrainLoss.js';
import type { GeoPoint } from '../../../models/types.js';

// --- Test helpers ---

/** Create a flat terrain lookup at a given elevation */
function makeFlatLookup(elevation: number) {
  return (_lat: number, _lng: number) => elevation;
}

/**
 * Create a ridge-shaped terrain lookup.
 * Returns `ridgeHeight` near `ridgeLat`, `baseHeight` everywhere else.
 */
function makeRidgeLookup(
  ridgeLat: number,
  ridgeHeight: number,
  baseHeight: number,
  ridgeWidth: number = 0.001,
) {
  return (lat: number, _lng: number) => {
    const dist = Math.abs(lat - ridgeLat);
    if (dist < ridgeWidth) return ridgeHeight;
    return baseHeight;
  };
}

/** Create a lookup that returns null (no data) */
function makeNullLookup() {
  return (_lat: number, _lng: number) => null;
}

// Test points ~10km apart (north-south along ~34.8°E in Israel)
const txPoint: GeoPoint = { lat: 31.0, lng: 34.8 };
const rxPoint: GeoPoint = { lat: 31.09, lng: 34.8 }; // ~10km north

// Short-distance test points (~2km apart)
const nearTx: GeoPoint = { lat: 31.0, lng: 34.8 };
const nearRx: GeoPoint = { lat: 31.018, lng: 34.8 }; // ~2km north

describe('knifeEdgeLoss', () => {
  it('returns 0 for nu <= -0.7 (adequate Fresnel clearance)', () => {
    expect(knifeEdgeLoss(-0.7)).toBe(0);
    expect(knifeEdgeLoss(-1.0)).toBe(0);
    expect(knifeEdgeLoss(-5.0)).toBe(0);
  });

  it('returns approximately 6 dB for nu = 0 (grazing)', () => {
    const loss = knifeEdgeLoss(0);
    // ITU-R P.526: J(0) ≈ 6.0-6.4 dB
    expect(loss).toBeGreaterThan(5.5);
    expect(loss).toBeLessThan(7.0);
  });

  it('returns approximately 13 dB for nu = 1 (moderate obstruction)', () => {
    const loss = knifeEdgeLoss(1);
    // ITU-R P.526: J(1) ≈ 12.5-13.5 dB
    expect(loss).toBeGreaterThan(12);
    expect(loss).toBeLessThan(14);
  });

  it('returns approximately 19 dB for nu = 2', () => {
    const loss = knifeEdgeLoss(2);
    // ITU-R P.526: J(2) ≈ 19.0 dB
    expect(loss).toBeGreaterThan(18);
    expect(loss).toBeLessThan(20);
  });

  it('increases monotonically with nu', () => {
    const values = [-0.5, 0, 0.5, 1, 1.5, 2, 3, 5];
    const losses = values.map(knifeEdgeLoss);
    for (let i = 1; i < losses.length; i++) {
      expect(losses[i]).toBeGreaterThanOrEqual(losses[i - 1]);
    }
  });

  it('returns non-negative for all valid nu values', () => {
    for (let nu = -0.7; nu <= 10; nu += 0.1) {
      expect(knifeEdgeLoss(nu)).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('calculateFresnelNu', () => {
  it('returns positive nu for obstruction above LoS', () => {
    // h = 10m above LoS, d1 = 5km, d2 = 5km, 900 MHz
    const nu = calculateFresnelNu(10, 5000, 5000, 900);
    expect(nu).toBeGreaterThan(0);
  });

  it('returns negative nu for point below LoS', () => {
    // h = -10m below LoS
    const nu = calculateFresnelNu(-10, 5000, 5000, 900);
    expect(nu).toBeLessThan(0);
  });

  it('returns 0 for zero distances', () => {
    expect(calculateFresnelNu(10, 0, 5000, 900)).toBe(0);
    expect(calculateFresnelNu(10, 5000, 0, 900)).toBe(0);
  });

  it('produces higher nu for higher frequency (smaller Fresnel zone)', () => {
    const nu900 = calculateFresnelNu(10, 5000, 5000, 900);
    const nu1800 = calculateFresnelNu(10, 5000, 5000, 1800);
    // Higher frequency → smaller wavelength → smaller Fresnel zone → higher nu
    expect(nu1800).toBeGreaterThan(nu900);
  });

  it('produces higher nu for taller obstruction', () => {
    const nu10 = calculateFresnelNu(10, 5000, 5000, 900);
    const nu50 = calculateFresnelNu(50, 5000, 5000, 900);
    expect(nu50).toBeGreaterThan(nu10);
  });

  it('Fresnel zone is largest at midpoint (d1*d2 maximized)', () => {
    // The first Fresnel zone radius R1 = sqrt(λ*d1*d2/(d1+d2)) is maximum at midpoint.
    // This means the same h produces LOWER nu at midpoint (more clearance).
    // Edge obstruction: d1=1km, d2=9km → Fresnel zone smaller → higher nu
    const nuMid = calculateFresnelNu(10, 5000, 5000, 900);
    const nuEdge = calculateFresnelNu(10, 1000, 9000, 900);
    // nu_edge > nu_mid because Fresnel zone is smaller near the edge
    expect(nuEdge).toBeGreaterThan(nuMid);
  });
});

describe('losHeightAtDistance', () => {
  it('returns TX height at distance 0', () => {
    expect(losHeightAtDistance(100, 50, 10000, 0)).toBe(100);
  });

  it('returns RX height at total distance', () => {
    expect(losHeightAtDistance(100, 50, 10000, 10000)).toBe(50);
  });

  it('returns midpoint height at half distance', () => {
    expect(losHeightAtDistance(100, 50, 10000, 5000)).toBe(75);
  });

  it('handles zero total distance', () => {
    expect(losHeightAtDistance(100, 50, 0, 0)).toBe(100);
  });
});

describe('sampleElevationProfile', () => {
  it('returns correct number of samples for given spacing', () => {
    const lookup = makeFlatLookup(100);
    const samples = sampleElevationProfile(txPoint, rxPoint, lookup, 100);
    // ~10km path with 100m spacing → ~101 samples
    expect(samples.length).toBeGreaterThan(90);
    expect(samples.length).toBeLessThan(115);
  });

  it('interpolates lat/lng correctly along path', () => {
    const lookup = makeFlatLookup(0);
    const samples = sampleElevationProfile(txPoint, rxPoint, lookup, 1000);

    // First sample should be at TX
    expect(samples[0].lat).toBeCloseTo(txPoint.lat, 4);
    expect(samples[0].lng).toBeCloseTo(txPoint.lng, 4);

    // Last sample should be at RX
    const last = samples[samples.length - 1];
    expect(last.lat).toBeCloseTo(rxPoint.lat, 4);
    expect(last.lng).toBeCloseTo(rxPoint.lng, 4);

    // Distance should increase monotonically
    for (let i = 1; i < samples.length; i++) {
      expect(samples[i].distance_m).toBeGreaterThan(samples[i - 1].distance_m);
    }
  });

  it('returns empty array for coincident points', () => {
    const lookup = makeFlatLookup(100);
    const samples = sampleElevationProfile(txPoint, txPoint, lookup);
    expect(samples.length).toBe(0);
  });

  it('uses fallback elevation (0) when lookup returns null', () => {
    const lookup = makeNullLookup();
    const samples = sampleElevationProfile(txPoint, rxPoint, lookup, 5000);
    expect(samples.length).toBeGreaterThan(0);
    samples.forEach((s) => expect(s.elevation_m).toBe(0));
  });
});

describe('calculateTerrainLoss', () => {
  it('returns zero loss for flat terrain', () => {
    const lookup = makeFlatLookup(100);
    const result = calculateTerrainLoss(txPoint, 30, rxPoint, 1.5, lookup, 900);
    expect(result.totalLoss_db).toBe(0);
    expect(result.isLoS).toBe(true);
    expect(result.obstructionCount).toBe(0);
  });

  it('returns zero loss when terrain is below LoS', () => {
    // TX at 100m elevation + 30m antenna = 130m absolute
    // RX at 100m elevation + 1.5m = 101.5m absolute
    // LoS line is well above 100m everywhere
    const lookup = makeFlatLookup(100);
    const result = calculateTerrainLoss(txPoint, 30, rxPoint, 1.5, lookup, 900);
    expect(result.totalLoss_db).toBe(0);
    expect(result.isLoS).toBe(true);
  });

  it('detects terrain obstruction above LoS', () => {
    // TX at 50m ground + 30m antenna = 80m, RX at 50m + 1.5m = 51.5m
    // Ridge at midpoint: 200m → well above the LoS line (~65m at midpoint)
    const midLat = (txPoint.lat + rxPoint.lat) / 2;
    const lookup = makeRidgeLookup(midLat, 200, 50);
    const result = calculateTerrainLoss(txPoint, 30, rxPoint, 1.5, lookup, 900);
    expect(result.totalLoss_db).toBeGreaterThan(0);
    expect(result.obstructionCount).toBeGreaterThan(0);
    expect(result.isLoS).toBe(false);
  });

  it('higher obstruction produces more loss', () => {
    const midLat = (nearTx.lat + nearRx.lat) / 2;

    // Small ridge: 80m (just above LoS)
    const lookupSmall = makeRidgeLookup(midLat, 80, 50);
    const resultSmall = calculateTerrainLoss(nearTx, 20, nearRx, 1.5, lookupSmall, 900);

    // Tall ridge: 200m (well above LoS)
    const lookupTall = makeRidgeLookup(midLat, 200, 50);
    const resultTall = calculateTerrainLoss(nearTx, 20, nearRx, 1.5, lookupTall, 900);

    expect(resultTall.totalLoss_db).toBeGreaterThan(resultSmall.totalLoss_db);
  });

  it('loss is capped at 35 dB', () => {
    // Massive ridge
    const midLat = (txPoint.lat + rxPoint.lat) / 2;
    const lookup = makeRidgeLookup(midLat, 5000, 50);
    const result = calculateTerrainLoss(txPoint, 30, rxPoint, 1.5, lookup, 900);
    expect(result.totalLoss_db).toBeLessThanOrEqual(35);
  });

  it('returns isLoS=true for clear path', () => {
    // All terrain at 0m, TX antenna at 30m → LoS line always above ground
    const lookup = makeFlatLookup(0);
    const result = calculateTerrainLoss(txPoint, 30, rxPoint, 1.5, lookup, 900);
    expect(result.isLoS).toBe(true);
  });

  it('handles null elevation lookups gracefully (returns 0 loss)', () => {
    const lookup = makeNullLookup();
    const result = calculateTerrainLoss(txPoint, 30, rxPoint, 1.5, lookup, 900);
    // With null lookups → fallback to 0m → TX at 30m, RX at 1.5m → LoS above 0m
    expect(result.totalLoss_db).toBe(0);
  });

  it('terrain at TX/RX elevation is taken into account', () => {
    // TX on a hilltop at 500m, RX in a valley at 100m
    // Ridge at midpoint at 400m: should be near/above LoS
    const midLat = (txPoint.lat + rxPoint.lat) / 2;
    const lookup = (lat: number, _lng: number) => {
      if (Math.abs(lat - txPoint.lat) < 0.001) return 500;
      if (Math.abs(lat - rxPoint.lat) < 0.001) return 100;
      if (Math.abs(lat - midLat) < 0.001) return 400;
      return 200;
    };
    const result = calculateTerrainLoss(txPoint, 30, rxPoint, 1.5, lookup, 900);
    // TX absolute: 530m, RX absolute: 101.5m, midpoint LoS: ~315.75m
    // Ridge at 400m > 315.75m → obstruction detected
    expect(result.obstructionCount).toBeGreaterThan(0);
    expect(result.totalLoss_db).toBeGreaterThan(0);
  });
});
