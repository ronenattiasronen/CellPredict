import type { AnalysisStatistics, Cell, GridPointResult, Scenario } from '../models/types.js';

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
 * Export cells as CSV — matches the import template format.
 * Flattens nested sectors into sector1_*, sector2_*, sector3_* columns.
 */
export function exportCellsCSV(cells: Cell[]): string {
  const headers = [
    'cell_id', 'name', 'latitude', 'longitude',
    'network', 'technology', 'frequency_mhz',
    'antenna_height_m', 'elevation_m', 'tx_power_dbm', 'antenna_gain_dbi',
    'mechanical_tilt', 'electrical_tilt',
    'qhyst_db', 'qrxlevmin_dbm',
    'sector1_id', 'sector1_azimuth', 'sector1_beamwidth', 'sector1_vbeamwidth',
    'sector2_id', 'sector2_azimuth', 'sector2_beamwidth', 'sector2_vbeamwidth',
    'sector3_id', 'sector3_azimuth', 'sector3_beamwidth', 'sector3_vbeamwidth',
  ];

  const rows = cells.map((c) => {
    const s1 = c.sectors[0];
    const s2 = c.sectors[1];
    const s3 = c.sectors[2];
    return [
      c.cell_id,
      c.name,
      c.latitude.toFixed(6),
      c.longitude.toFixed(6),
      c.network,
      c.technology,
      c.frequency_mhz,
      c.antenna_height_m,
      c.elevation_m ?? '',
      c.tx_power_dbm,
      c.antenna_gain_dbi,
      c.mechanical_tilt,
      c.electrical_tilt,
      c.qhyst_db,
      c.qrxlevmin_dbm,
      s1?.sector_id ?? '', s1?.azimuth_deg ?? '', s1?.beamwidth_deg ?? '', s1?.vertical_beamwidth_deg ?? '',
      s2?.sector_id ?? '', s2?.azimuth_deg ?? '', s2?.beamwidth_deg ?? '', s2?.vertical_beamwidth_deg ?? '',
      s3?.sector_id ?? '', s3?.azimuth_deg ?? '', s3?.beamwidth_deg ?? '', s3?.vertical_beamwidth_deg ?? '',
    ].join(',');
  });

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
