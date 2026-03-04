import type { ColorBand } from '../models/types.js';

// ============================================================
// Heatmap Color Profiles
// ============================================================

// --- Module 1: RSS-based colors ---

/** Detailed RSS color profile (6 bands) */
export const DETAILED_RSS_COLORS: ColorBand[] = [
  { min: -65, max: Infinity, color: '#006400', label: 'Excellent (> -65 dBm)' },
  { min: -75, max: -65, color: '#00AA00', label: 'Good (-65 to -75 dBm)' },
  { min: -85, max: -75, color: '#FFD700', label: 'Fair (-75 to -85 dBm)' },
  { min: -95, max: -85, color: '#FF8C00', label: 'Weak (-85 to -95 dBm)' },
  { min: -105, max: -95, color: '#FF0000', label: 'Poor (-95 to -105 dBm)' },
  { min: -Infinity, max: -105, color: '#808080', label: 'No coverage (< -105 dBm)' },
];

/** Binary RSS color profile (GO/NO-GO) */
export const BINARY_RSS_COLORS: ColorBand[] = [
  { min: -85, max: Infinity, color: '#00AA00', label: 'Adequate coverage' },
  { min: -Infinity, max: -85, color: '#808080', label: 'Insufficient coverage' },
];

/** Default binary threshold in dBm */
export const DEFAULT_BINARY_THRESHOLD = -85;

// --- Module 2: Reverse positioning colors ---

export const DETAILED_REVERSE_COLORS: ColorBand[] = [
  { min: -75, max: Infinity, color: '#006400', label: 'Excellent position' },
  { min: -85, max: -75, color: '#00AA00', label: 'Good position' },
  { min: -95, max: -85, color: '#FFD700', label: 'Fair position' },
  { min: -105, max: -95, color: '#FF8C00', label: 'Problematic position' },
  { min: -Infinity, max: -105, color: '#FF0000', label: 'Not viable' },
];

// --- Module 3: Decision margin colors ---

/** Detailed decision margin color profile */
export const DETAILED_DECISION_COLORS: ColorBand[] = [
  { min: 10, max: Infinity, color: '#006400', label: 'Excellent (> +10 dB)' },
  { min: 5, max: 10, color: '#00AA00', label: 'Good (+5 to +10 dB)' },
  { min: 0, max: 5, color: '#FFD700', label: 'Marginal (0 to +5 dB)' },
];

/** Color for PARTIAL result (power OK, Qhyst not met) */
export const PARTIAL_COLOR = '#FF8C00'; // Orange

/** Color for FAILURE result */
export const FAILURE_COLOR = '#FF0000'; // Red

/** Binary decision color profile */
export const BINARY_DECISION_COLORS = {
  success: '#00AA00', // Green
  failure: '#FF0000', // Red
};

// --- Best Server Map ---

/** Palette of distinguishable colors for Best Server Map (16 colors) */
export const BEST_SERVER_PALETTE: string[] = [
  '#E6194B', // Red
  '#3CB44B', // Green
  '#FFE119', // Yellow
  '#4363D8', // Blue
  '#F58231', // Orange
  '#911EB4', // Purple
  '#42D4F4', // Cyan
  '#F032E6', // Magenta
  '#BFEF45', // Lime
  '#FABED4', // Pink
  '#469990', // Teal
  '#DCBEFF', // Lavender
  '#9A6324', // Brown
  '#800000', // Maroon
  '#AAFFC3', // Mint
  '#808000', // Olive
];

// --- Utility ---

/**
 * Get the color for a given RSS value from a color band array.
 * Color bands are checked from first to last; first match wins.
 * Returns null for the worst (last) band — these "no coverage" points
 * are not rendered on the heatmap, avoiding grey squares at coverage edges.
 */
export function getColorForValue(value: number, bands: ColorBand[]): string | null {
  for (let i = 0; i < bands.length; i++) {
    const band = bands[i];
    if (value > band.min && value <= band.max) {
      // Last band = "no coverage" → return null so heatmap skips rendering
      if (i === bands.length - 1) return null;
      return band.color;
    }
  }
  // Edge case: value below all bands → no coverage
  return null;
}
