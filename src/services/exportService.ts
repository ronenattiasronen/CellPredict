import type { AnalysisStatistics, GridPointResult, Scenario } from '../models/types.js';

/**
 * Export results as CSV for external analysis.
 */
export function exportResultsCSV(results: GridPointResult[]): string {
  const headers = [
    'lat',
    'lng',
    'serving_cell_id',
    'serving_sector_id',
    'serving_cell_rss_dbm',
    'system_rss_dbm',
    'decision_result',
    'margin_db',
    'confidence',
  ];

  const rows = results.map((r) =>
    [
      r.lat.toFixed(6),
      r.lng.toFixed(6),
      r.serving_cell_id,
      r.serving_sector_id,
      r.serving_cell_rss_dbm.toFixed(2),
      r.system_rss_dbm?.toFixed(2) ?? '',
      r.decision_result ?? '',
      r.margin_db?.toFixed(2) ?? '',
      r.confidence,
    ].join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}

/**
 * Export scenarios as CSV for comparison.
 */
export function exportScenariosCSV(scenarios: Scenario[]): string {
  const headers = [
    'scenario_id',
    'session_name',
    'system_id',
    'lat',
    'lng',
    'antenna_height_m',
    'environment_type',
    'reliability_percent',
    'success_rate_percent',
    'median_margin_db',
    'confidence',
    'created_at',
  ];

  const rows = scenarios.map((s) =>
    [
      s.scenario_id,
      s.session_name,
      s.system_id,
      s.position.lat.toFixed(6),
      s.position.lng.toFixed(6),
      s.antenna_height_m,
      s.environment_type,
      s.reliability_percent,
      s.success_rate_percent.toFixed(2),
      s.median_margin_db.toFixed(2),
      s.confidence,
      s.created_at,
    ].join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}

/**
 * Generate JSON report with full analysis details.
 */
export function exportAnalysisJSON(params: {
  results: GridPointResult[];
  statistics?: AnalysisStatistics;
  scenarios?: Scenario[];
}): string {
  return JSON.stringify(params, null, 2);
}

/**
 * Trigger download of text content as a file.
 */
export function downloadFile(
  content: string,
  filename: string,
  mimeType: string = 'text/plain',
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
