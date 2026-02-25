import type { EnvironmentType } from '../models/types.js';

// ============================================================
// Morphology (Environment) Parameters
// ============================================================

export interface MorphologyConfig {
  label: string;
  description: string;
  /** C_m correction factor for COST-231 model (dB) */
  cm: number;
  /** Whether to use the dense urban a(hm) formula */
  useDenseUrbanAhm: boolean;
  /** FSPL urban margin when falling back (dB) */
  fsplMargin: number;
}

export const MORPHOLOGY_CONFIGS: Record<EnvironmentType, MorphologyConfig> = {
  dense_urban: {
    label: 'Dense Urban',
    description: 'Major city centers (downtown areas). Dense construction, narrow streets.',
    cm: 3.0,
    useDenseUrbanAhm: true,
    fsplMargin: 12,
  },
  urban: {
    label: 'Urban',
    description:
      'Urban residential areas, medium cities, industrial zones.',
    cm: 3.0,
    useDenseUrbanAhm: false,
    fsplMargin: 12,
  },
  suburban: {
    label: 'Suburban',
    description:
      'Residential neighborhoods, suburbs, scattered construction.',
    cm: 0,
    useDenseUrbanAhm: false,
    fsplMargin: 8,
  },
  rural: {
    label: 'Rural / Open',
    description:
      'Agricultural areas, desert, open terrain, highways.',
    cm: 0,
    useDenseUrbanAhm: false,
    fsplMargin: 3,
  },
};

/** Default environment type */
export const DEFAULT_ENVIRONMENT: EnvironmentType = 'urban';
