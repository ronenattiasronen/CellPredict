import { useEffect, useState } from 'react';
import { useTerrainStore } from '../../stores/terrainStore.js';
import { getCachedTerrainTileCount, clearCachedTerrainTiles } from '../../services/elevationDbService.js';
import { Tooltip } from '../ui/Tooltip.js';

export function TerrainPanel() {
  const {
    terrainEnabled,
    setTerrainEnabled,
    showTerrainOverlay,
    setShowTerrainOverlay,
    cachedTileCount,
    setCachedTileCount,
  } = useTerrainStore();

  const [isClearing, setIsClearing] = useState(false);

  // Load cached tile count on mount
  useEffect(() => {
    getCachedTerrainTileCount()
      .then((count) => setCachedTileCount(count))
      .catch(() => setCachedTileCount(0));
  }, [setCachedTileCount]);

  const handleClearCache = async () => {
    setIsClearing(true);
    try {
      await clearCachedTerrainTiles();
      setCachedTileCount(0);
    } catch (err) {
      console.warn('[TerrainPanel] Failed to clear terrain cache:', err);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-slate-700">Terrain</h3>

      {/* Status */}
      <div className="space-y-1 text-xs">
        <div className="flex items-center gap-2">
          <span className={`w-1.5 h-1.5 rounded-full ${terrainEnabled ? 'bg-green-500' : 'bg-slate-300'}`} />
          <span className="text-slate-500 w-20">Status</span>
          <span className={terrainEnabled ? 'text-slate-700' : 'text-slate-400'}>
            {terrainEnabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`w-1.5 h-1.5 rounded-full ${cachedTileCount > 0 ? 'bg-blue-400' : 'bg-slate-300'}`} />
          <span className="text-slate-500 w-20">Cached tiles</span>
          <span className={cachedTileCount > 0 ? 'text-slate-700' : 'text-slate-400'}>
            {cachedTileCount} tiles
          </span>
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="terrain-enabled"
            checked={terrainEnabled}
            onChange={(e) => setTerrainEnabled(e.target.checked)}
            className="accent-blue-600"
          />
          <label htmlFor="terrain-enabled" className="text-xs text-slate-600 cursor-pointer">
            Include terrain in calculations
          </label>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="terrain-overlay"
            checked={showTerrainOverlay}
            onChange={(e) => setShowTerrainOverlay(e.target.checked)}
            className="accent-blue-600"
          />
          <label htmlFor="terrain-overlay" className="text-xs text-slate-600 cursor-pointer">
            Show topographic overlay on map
          </label>
        </div>
      </div>

      {/* How it works */}
      <div className="bg-slate-50 rounded p-2 text-[10px] text-slate-600 space-y-1">
        <p className="font-medium text-slate-700">How it works</p>
        <p>
          Elevation tiles are automatically fetched from Mapzen Terrain Tiles
          (AWS S3) when analysis runs. Tiles cover ~4m resolution and are
          cached locally in your browser for reuse.
        </p>
        <p>
          When enabled, terrain diffraction loss (ITU-R P.526 knife-edge model)
          is computed along each TX-RX path and subtracted from the signal
          strength, similar to building obstruction loss.
        </p>
      </div>

      {/* Data source info */}
      <div className="space-y-1 text-[10px] text-slate-500">
        <p><span className="font-medium text-slate-600">Source:</span> Mapzen Terrain Tiles (AWS public dataset)</p>
        <p><span className="font-medium text-slate-600">Resolution:</span> ~4.1m/pixel at zoom 15 (Israel latitude)</p>
        <p><span className="font-medium text-slate-600">Model:</span> ITU-R P.526 single knife-edge diffraction</p>
        <p><span className="font-medium text-slate-600">Max loss:</span> 35 dB cap per path</p>
      </div>

      {/* Cache management */}
      <div className="space-y-1.5">
        <Tooltip content="Remove all cached terrain elevation tiles from your browser">
          <button
            className="w-full text-[10px] px-2 py-1.5 rounded bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-40"
            onClick={handleClearCache}
            disabled={isClearing || cachedTileCount === 0}
          >
            {isClearing ? 'Clearing...' : 'Clear Cached Tiles'}
          </button>
        </Tooltip>
      </div>

      {cachedTileCount === 0 && (
        <p className="text-xs text-slate-400 text-center py-2">
          No tiles cached. Tiles will be fetched automatically when you run analysis.
        </p>
      )}
    </div>
  );
}
