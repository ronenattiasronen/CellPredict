import { useMapEvents } from 'react-leaflet';
import { useMapInteractionStore, selectHeatmapResults } from '../../stores/mapInteractionStore.js';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';

/**
 * Finds the nearest grid point to a click position within the grid resolution distance.
 */
function findNearestGridPoint(
  lat: number,
  lng: number,
  resolutionM: number,
) {
  const state = useMapInteractionStore.getState();
  const heatmapResults = selectHeatmapResults(state);
  const { setSelectedGridPoint } = state;

  if (heatmapResults.length === 0) return;

  // Convert resolution to approximate degrees
  const thresholdDeg = (resolutionM / 111320) * 1.5;

  let nearest = heatmapResults[0];
  let minDist = Infinity;

  for (const point of heatmapResults) {
    const dlat = point.lat - lat;
    const dlng = point.lng - lng;
    const dist = dlat * dlat + dlng * dlng;
    if (dist < minDist) {
      minDist = dist;
      nearest = point;
    }
  }

  // Check if nearest point is within threshold
  if (Math.sqrt(minDist) <= thresholdDeg) {
    setSelectedGridPoint(nearest);
    // Switch to results tab to show detail
    useUISettingsStore.getState().setSidePanelTab('results');
  }
}

export function MapClickHandler() {
  const { clickMode, isDrawing, setClickMode } =
    useMapInteractionStore();
  const gridResolution = useUISettingsStore((s) => s.gridResolutionM);

  useMapEvents({
    click(e) {
      if (isDrawing) return; // Drawing handles its own clicks

      if (clickMode === 'target') {
        useMapInteractionStore.getState().addTargetPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
        setClickMode(null);
      } else if (clickMode === 'deployment') {
        useMapInteractionStore.getState().addDeploymentPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
        setClickMode(null);
      } else {
        // Default: select nearest grid point
        findNearestGridPoint(e.latlng.lat, e.latlng.lng, gridResolution);
      }
    },
  });

  return null;
}
