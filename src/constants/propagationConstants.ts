// ============================================================
// Propagation Model Constants & Valid Ranges
// ============================================================

/** Okumura-Hata model valid parameter ranges */
export const HATA_VALID_RANGES = {
  frequency: { min: 150, max: 1500 }, // MHz
  baseHeight: { min: 30, max: 200 }, // meters
  mobileHeight: { min: 1, max: 10 }, // meters
  distance: { min: 1, max: 20 }, // km
} as const;

/** COST-231 Hata model valid parameter ranges */
export const COST231_VALID_RANGES = {
  frequency: { min: 1500, max: 2000 }, // MHz
  baseHeight: { min: 30, max: 200 }, // meters
  mobileHeight: { min: 1, max: 10 }, // meters
  distance: { min: 1, max: 20 }, // km
} as const;

/** Thresholds for FSPL fallback */
export const FSPL_FALLBACK_THRESHOLDS = {
  /** Below this antenna height, ALWAYS fall back to FSPL */
  criticalHeight_m: 10,
  /** Below this distance, ALWAYS fall back to FSPL */
  criticalDistance_km: 0.2, // 200 meters
} as const;

/** Urban margins added to FSPL when used as fallback for low antenna heights */
export const FSPL_URBAN_MARGINS: Record<string, number> = {
  dense_urban: 12,
  urban: 12,
  suburban: 8,
  rural: 3,
} as const;

/** C_m correction factor for COST-231 model */
export const COST231_CM: Record<string, number> = {
  dense_urban: 3.0,
  urban: 3.0,
  suburban: 0,
  rural: 0,
} as const;

/** Okumura-Hata model coefficients */
export const HATA_COEFFICIENTS = {
  A: 69.55,
  B: 26.16,
  C: 13.82,
  D: 44.9,
  E: 6.55,
} as const;

/** COST-231 model coefficients */
export const COST231_COEFFICIENTS = {
  A: 46.3,
  B: 33.9,
  C: 13.82,
  D: 44.9,
  E: 6.55,
} as const;

/** Frequency threshold for choosing between Hata and COST-231 */
export const FREQUENCY_MODEL_THRESHOLD = 1500; // MHz
