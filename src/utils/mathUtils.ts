// ============================================================
// Mathematical Utility Functions
// ============================================================

/** Log base 10 (wrapper for clarity in propagation formulas) */
export function log10(x: number): number {
  return Math.log10(x);
}

/** Convert degrees to radians */
export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Convert radians to degrees */
export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Clamp a value between min and max */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Normalize an angle to [0, 360) range.
 */
export function normalizeAngle(deg: number): number {
  let result = deg % 360;
  if (result < 0) result += 360;
  return result;
}

/**
 * Compute the shortest angular distance between two angles in degrees.
 * Always returns a value in [0, 180].
 * Correctly handles the 0/360 boundary.
 */
export function angleDifference(a: number, b: number): number {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return diff > 180 ? 360 - diff : diff;
}
