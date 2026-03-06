import { describe, it, expect } from 'vitest';
import { calculateBuildingLoss } from '../../../modules/propagation/buildingLoss.js';
import type { Building, GeoPoint } from '../../../models/types.js';

// Helper: create a simple rectangular building polygon
function makeBuilding(
  centerLat: number,
  centerLng: number,
  size: number = 0.0002,
  height_m: number = 20,
  material: Building['material'] = 'mixed',
): Building {
  const half = size / 2;
  return {
    id: `bld-test-${Math.random().toString(36).slice(2)}`,
    polygon: [
      [centerLng - half, centerLat - half],
      [centerLng + half, centerLat - half],
      [centerLng + half, centerLat + half],
      [centerLng - half, centerLat + half],
      [centerLng - half, centerLat - half], // close ring
    ],
    height_m,
    material,
  };
}

describe('calculateBuildingLoss', () => {
  const txPoint: GeoPoint = { lat: 32.074, lng: 34.790 };
  const rxPoint: GeoPoint = { lat: 32.078, lng: 34.790 };

  it('returns zero loss when no buildings are provided', () => {
    const result = calculateBuildingLoss(txPoint, 40, rxPoint, 1.5, [], 900);
    expect(result.totalLoss_db).toBe(0);
    expect(result.buildingsIntersected).toBe(0);
    expect(result.isLoS).toBe(true);
    expect(result.details).toHaveLength(0);
  });

  it('returns zero loss when buildings do not intersect the LoS ray', () => {
    // Building far to the east, not between tx and rx
    const building = makeBuilding(32.076, 34.800, 0.0002, 30);
    const result = calculateBuildingLoss(txPoint, 40, rxPoint, 1.5, [building], 900);
    expect(result.totalLoss_db).toBe(0);
    expect(result.isLoS).toBe(true);
  });

  it('detects building obstruction on the LoS path', () => {
    // Building directly between tx and rx
    const building = makeBuilding(32.076, 34.790, 0.001, 50, 'concrete');
    const result = calculateBuildingLoss(txPoint, 40, rxPoint, 1.5, [building], 900);
    expect(result.totalLoss_db).toBeGreaterThan(0);
    expect(result.buildingsIntersected).toBe(1);
    expect(result.isLoS).toBe(false);
    expect(result.details).toHaveLength(1);
    expect(result.details[0].loss_db).toBeGreaterThanOrEqual(18); // concrete base loss
  });

  it('sums loss from multiple buildings on the path', () => {
    const b1 = makeBuilding(32.075, 34.790, 0.001, 40, 'mixed');
    const b2 = makeBuilding(32.077, 34.790, 0.001, 40, 'mixed');
    const result = calculateBuildingLoss(txPoint, 40, rxPoint, 1.5, [b1, b2], 900);
    expect(result.buildingsIntersected).toBe(2);
    expect(result.totalLoss_db).toBeGreaterThan(result.details[0].loss_db);
  });

  it('applies higher loss for concrete than glass', () => {
    const concrete = makeBuilding(32.076, 34.790, 0.001, 50, 'concrete');
    const glass = makeBuilding(32.076, 34.790, 0.001, 50, 'glass');

    const r1 = calculateBuildingLoss(txPoint, 40, rxPoint, 1.5, [concrete], 900);
    const r2 = calculateBuildingLoss(txPoint, 40, rxPoint, 1.5, [glass], 900);

    expect(r1.totalLoss_db).toBeGreaterThan(r2.totalLoss_db);
  });

  it('returns LoS when building is too short to obstruct', () => {
    // Very short building (2m) with high antenna (40m) — clear LoS
    const building = makeBuilding(32.076, 34.790, 0.001, 2);
    const result = calculateBuildingLoss(txPoint, 40, rxPoint, 1.5, [building], 900);
    expect(result.isLoS).toBe(true);
    expect(result.totalLoss_db).toBe(0);
  });

  it('handles empty polygon gracefully', () => {
    const badBuilding: Building = {
      id: 'bad', polygon: [], height_m: 20, material: 'mixed',
    };
    const result = calculateBuildingLoss(txPoint, 40, rxPoint, 1.5, [badBuilding], 900);
    expect(result.totalLoss_db).toBe(0);
  });

  it('caps total building loss at 60 dB for many buildings', () => {
    // Create 10 concrete buildings along the path (each adds 18+ dB)
    // Uncapped total would be 180+ dB, but should be capped at 60 dB
    const buildings: Building[] = [];
    for (let i = 0; i < 10; i++) {
      const lat = 32.074 + (i + 1) * 0.0004; // spread along path
      buildings.push(makeBuilding(lat, 34.790, 0.001, 50, 'concrete'));
    }
    const result = calculateBuildingLoss(txPoint, 2, rxPoint, 1.5, buildings, 900);
    expect(result.totalLoss_db).toBeLessThanOrEqual(60);
    expect(result.buildingsIntersected).toBeGreaterThan(0);
  });

  it('early terminates when accumulated loss exceeds cap', () => {
    // 20 buildings along the path — should stop checking after cap is reached
    const buildings: Building[] = [];
    for (let i = 0; i < 20; i++) {
      const lat = 32.074 + (i + 1) * 0.0002;
      buildings.push(makeBuilding(lat, 34.790, 0.001, 50, 'concrete'));
    }
    const result = calculateBuildingLoss(txPoint, 2, rxPoint, 1.5, buildings, 900);
    // Total must be capped
    expect(result.totalLoss_db).toBeLessThanOrEqual(60);
    // Not all 20 buildings should be counted (early termination)
    expect(result.buildingsIntersected).toBeLessThan(20);
  });
});
