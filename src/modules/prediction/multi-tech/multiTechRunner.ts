import { runComparisonSweep } from '../comparison/comparisonEngine.js';
import { computeStatistics } from '../comparison/statisticsEngine.js';
import type {
  GeoPoint,
  Cell,
  SystemProfile,
  Technology,
  EnvironmentType,
  ReliabilityLevel,
  GridPointResult,
  AnalysisStatistics,
} from '../../../models/types.js';

export interface TechResult {
  technology: Technology;
  results: GridPointResult[];
  statistics: AnalysisStatistics;
}

export interface MultiTechResult {
  techResults: TechResult[];
  bestTechnology: Technology | null;
}

/**
 * Run Module 3 comparison for each technology separately.
 * Filters cells by technology and runs comparison for each.
 */
export function runMultiTech(params: {
  grid: GeoPoint[];
  targetPoint: GeoPoint;
  cells: Cell[];
  system: SystemProfile;
  environmentType: EnvironmentType;
  reliabilityPercent: ReliabilityLevel;
  hm_m: number;
  technologies?: Technology[];
}): MultiTechResult {
  const {
    grid,
    targetPoint,
    cells,
    system,
    environmentType,
    reliabilityPercent,
    hm_m,
    technologies = ['2G', '3G', '4G'],
  } = params;

  const techResults: TechResult[] = [];

  for (const tech of technologies) {
    // Filter cells by technology
    const techCells = cells.filter((c) => c.technology === tech);

    if (techCells.length === 0) continue;

    // Create a system profile for this technology
    const techSystem: SystemProfile = {
      ...system,
      technology: tech,
    };

    const analysisParams = {
      environmentType,
      reliabilityPercent,
      hm_m,
      technology: tech,
    };

    // Run comparison sweep
    const results = runComparisonSweep(
      grid,
      targetPoint,
      techCells,
      techSystem,
      analysisParams,
    );

    const statistics = computeStatistics(results);

    techResults.push({
      technology: tech,
      results,
      statistics,
    });
  }

  // Determine best technology by success rate
  let bestTechnology: Technology | null = null;
  let bestSuccessRate = -1;
  for (const tr of techResults) {
    if (tr.statistics.success_rate_percent > bestSuccessRate) {
      bestSuccessRate = tr.statistics.success_rate_percent;
      bestTechnology = tr.technology;
    }
  }

  return { techResults, bestTechnology };
}
