import { useState, useRef, useMemo } from 'react';
import { useBuildingStore } from '../../stores/buildingStore.js';
import { fetchBuildingsFromOSM } from '../../services/osmBuildingService.js';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import { Tooltip } from '../ui/Tooltip.js';

export function BuildingsPanel() {
  const {
    buildings,
    showBuildings,
    setShowBuildings,
    loadFromGeoJSON,
    addBuildings,
    clearBuildings,
    selectedBuildingId,
    setSelectedBuildingId,
  } = useBuildingStore();

  const [isFetching, setIsFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastFetchCount, setLastFetchCount] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(100);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const polygon = useMapInteractionStore((s) => s.polygon);

  // Import GeoJSON file
  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = ev.target?.result;
        if (typeof text !== 'string') return;
        const geojson = JSON.parse(text) as GeoJSON.FeatureCollection;
        const count = loadFromGeoJSON(geojson);
        setLastFetchCount(count);
        setFetchError(null);
      } catch (err) {
        setFetchError(`Failed to parse GeoJSON: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    reader.readAsText(file);
    // Reset so same file can be re-imported
    e.target.value = '';
  };

  // Fetch buildings from OSM for the polygon area
  const handleOSMFetch = async () => {
    if (!polygon) {
      setFetchError('Draw a polygon first to define the fetch area.');
      return;
    }

    setIsFetching(true);
    setFetchError(null);
    setLastFetchCount(null);

    try {
      // Get bounding box from polygon coordinates
      let south = Infinity, west = Infinity, north = -Infinity, east = -Infinity;
      for (const ring of polygon.coordinates) {
        for (const coord of ring) {
          const [lng, lat] = coord;
          south = Math.min(south, lat);
          west = Math.min(west, lng);
          north = Math.max(north, lat);
          east = Math.max(east, lng);
        }
      }

      const fetchedBuildings = await fetchBuildingsFromOSM({ south, west, north, east });
      if (fetchedBuildings.length > 0) {
        addBuildings(fetchedBuildings);
        setLastFetchCount(fetchedBuildings.length);
      } else {
        setFetchError('No buildings found in this area.');
      }
    } catch (err) {
      setFetchError(`OSM fetch failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsFetching(false);
    }
  };

  // Stats
  const withHeight = buildings.filter((b) => b.height_m !== 12).length; // non-default height
  const avgHeight = buildings.length > 0
    ? (buildings.reduce((sum, b) => sum + b.height_m, 0) / buildings.length).toFixed(1)
    : '0';

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-700">Buildings</h3>

      {/* Status */}
      <div className="space-y-1 text-xs">
        <div className="flex items-center gap-2">
          <span className={`w-1.5 h-1.5 rounded-full ${buildings.length > 0 ? 'bg-green-500' : 'bg-slate-300'}`} />
          <span className="text-slate-500 w-20">Total</span>
          <span className={buildings.length > 0 ? 'text-slate-700' : 'text-slate-400'}>
            {buildings.length} buildings
          </span>
        </div>
        {buildings.length > 0 && (
          <>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
              <span className="text-slate-500 w-20">With height</span>
              <span className="text-slate-700">{withHeight}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
              <span className="text-slate-500 w-20">Avg height</span>
              <span className="text-slate-700">{avgHeight} m</span>
            </div>
          </>
        )}
      </div>

      {/* Visibility toggle */}
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="show-buildings"
          checked={showBuildings}
          onChange={(e) => setShowBuildings(e.target.checked)}
          className="accent-blue-600"
        />
        <label htmlFor="show-buildings" className="text-xs text-slate-600 cursor-pointer">
          Show buildings on map
        </label>
      </div>

      {/* Action buttons */}
      <div className="space-y-1.5">
        <Tooltip content="Import building outlines from a GeoJSON file">
          <button
            className="w-full text-[10px] px-2 py-1.5 rounded bg-blue-50 text-blue-600 hover:bg-blue-100"
            onClick={() => fileInputRef.current?.click()}
          >
            Import GeoJSON
          </button>
        </Tooltip>
        <input
          ref={fileInputRef}
          type="file"
          accept=".geojson,.json"
          className="hidden"
          onChange={handleFileImport}
        />

        <Tooltip content="Auto-fetch building data from OpenStreetMap for the polygon area">
          <button
            className="w-full text-[10px] px-2 py-1.5 rounded bg-amber-50 text-amber-600 hover:bg-amber-100 disabled:opacity-40"
            onClick={handleOSMFetch}
            disabled={isFetching || !polygon}
          >
            {isFetching ? 'Fetching...' : 'Fetch from OSM'}
          </button>
        </Tooltip>

        <Tooltip content="Remove all buildings">
          <button
            className="w-full text-[10px] px-2 py-1.5 rounded bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-40"
            onClick={clearBuildings}
            disabled={buildings.length === 0}
          >
            Clear Buildings
          </button>
        </Tooltip>
      </div>

      {/* Feedback messages */}
      {lastFetchCount !== null && !fetchError && (
        <div className="text-[10px] text-green-600 bg-green-50 rounded px-2 py-1">
          Loaded {lastFetchCount} buildings
        </div>
      )}
      {fetchError && (
        <div className="text-[10px] text-red-600 bg-red-50 rounded px-2 py-1">
          {fetchError}
        </div>
      )}

      {/* Building list with search and pagination */}
      {buildings.length > 0 && (
        <>
          {/* Search filter */}
          {buildings.length > 10 && (
            <input
              type="text"
              placeholder="Search buildings..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setVisibleCount(100); }}
              className="w-full text-[10px] px-2 py-1 rounded border border-slate-200 focus:border-blue-400 focus:outline-none"
            />
          )}

          <BuildingList
            buildings={buildings}
            searchQuery={searchQuery}
            visibleCount={visibleCount}
            selectedBuildingId={selectedBuildingId}
            setSelectedBuildingId={setSelectedBuildingId}
            onShowMore={() => setVisibleCount((c) => c + 100)}
          />
        </>
      )}

      {buildings.length === 0 && (
        <p className="text-xs text-slate-400 text-center py-2">
          No buildings loaded. Import GeoJSON or fetch from OSM.
        </p>
      )}
    </div>
  );
}

/** Filterable, paginated building list sub-component */
function BuildingList({
  buildings,
  searchQuery,
  visibleCount,
  selectedBuildingId,
  setSelectedBuildingId,
  onShowMore,
}: {
  buildings: { id: string; name?: string; height_m: number; material: string }[];
  searchQuery: string;
  visibleCount: number;
  selectedBuildingId: string | null;
  setSelectedBuildingId: (id: string | null) => void;
  onShowMore: () => void;
}) {
  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return buildings;
    const q = searchQuery.toLowerCase();
    return buildings.filter(
      (b) =>
        (b.name ?? '').toLowerCase().includes(q) ||
        `${b.height_m}m`.includes(q) ||
        b.material.toLowerCase().includes(q),
    );
  }, [buildings, searchQuery]);

  const visible = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visible.length;

  return (
    <div className="max-h-64 overflow-y-auto space-y-0.5">
      {searchQuery && (
        <div className="text-[10px] text-slate-400 px-1">
          {filtered.length} of {buildings.length} buildings match
        </div>
      )}
      {visible.map((b, idx) => (
        <div
          key={b.id}
          className={`text-[10px] px-1 py-0.5 rounded flex items-center justify-between cursor-pointer transition-colors ${
            b.id === selectedBuildingId
              ? 'bg-blue-100 text-blue-700'
              : 'text-slate-500 hover:bg-slate-50'
          }`}
          onClick={() => setSelectedBuildingId(b.id === selectedBuildingId ? null : b.id)}
        >
          <span className="shrink-0 w-5 text-slate-400 text-right mr-1">
            {idx + 1}.
          </span>
          <span className="truncate flex-1">
            {b.name || b.id.slice(0, 12)}
          </span>
          <span className={`ml-2 shrink-0 ${b.id === selectedBuildingId ? 'text-blue-500' : 'text-slate-400'}`}>
            {b.height_m}m · {b.material}
          </span>
        </div>
      ))}
      {remaining > 0 && (
        <button
          className="w-full text-[10px] text-blue-500 hover:text-blue-700 text-center py-1 hover:bg-blue-50 rounded"
          onClick={onShowMore}
        >
          Show more ({remaining} remaining)
        </button>
      )}
    </div>
  );
}
