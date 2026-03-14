import { useState, useCallback, useEffect } from 'react';
import type { CoordFormat } from '../../utils/coordinateConverter.js';
import {
  formatCoordinate,
  parseCoordinate,
  COORD_FORMATS,
} from '../../utils/coordinateConverter.js';
import { useUISettingsStore } from '../../stores/uiSettingsStore.js';

interface CoordinateEditorProps {
  lat: number;
  lng: number;
  onUpdate: (lat: number, lng: number) => void;
  label?: string;
}

export function CoordinateEditor({
  lat,
  lng,
  onUpdate,
  label,
}: CoordinateEditorProps) {
  const [open, setOpen] = useState(false);
  const format = useUISettingsStore((s) => s.coordinateFormat);
  const setCoordinateFormat = useUISettingsStore((s) => s.setCoordinateFormat);
  const [inputValue, setInputValue] = useState(() =>
    formatCoordinate(lat, lng, format),
  );
  const [error, setError] = useState('');

  // Re-format when parent coordinates change externally or global format changes
  useEffect(() => {
    setInputValue(formatCoordinate(lat, lng, format));
    setError('');
  }, [lat, lng, format]);

  const handleFormatChange = useCallback(
    (newFormat: CoordFormat) => {
      setCoordinateFormat(newFormat);
      setInputValue(formatCoordinate(lat, lng, newFormat));
      setError('');
    },
    [lat, lng, setCoordinateFormat],
  );

  const handleApply = useCallback(() => {
    const result = parseCoordinate(inputValue, format);
    if (result === null) {
      setError(`Invalid ${format} coordinate`);
      return;
    }
    setError('');
    onUpdate(result.lat, result.lng);
  }, [inputValue, format, onUpdate]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        handleApply();
      }
    },
    [handleApply],
  );

  if (!open) {
    return (
      <button
        className="text-[10px] text-blue-600 hover:text-blue-800 underline"
        onClick={() => setOpen(true)}
        type="button"
      >
        {label ? `Edit ${label} Coordinates` : 'Edit Coordinates'}
      </button>
    );
  }

  return (
    <div className="space-y-1">
      {label && (
        <div className="text-[10px] text-slate-500 font-medium">{label} Coordinates</div>
      )}

      <div className="flex items-center gap-1">
        {/* Format dropdown */}
        <select
          className="text-xs border border-slate-200 rounded px-1 py-1 bg-white"
          value={format}
          onChange={(e) => handleFormatChange(e.target.value as CoordFormat)}
        >
          {COORD_FORMATS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.value}
            </option>
          ))}
        </select>

        {/* Coordinate input */}
        <input
          className={`flex-1 text-xs border rounded px-2 py-1 font-mono ${
            error ? 'border-red-400' : 'border-slate-200'
          }`}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setError('');
          }}
          onKeyDown={handleKeyDown}
        />

        {/* Apply button */}
        <button
          className="px-2 py-1 rounded text-xs font-medium bg-blue-600 text-white hover:bg-blue-700"
          onClick={handleApply}
          type="button"
        >
          Apply
        </button>

        {/* Close button */}
        <button
          className="px-1.5 py-1 rounded text-xs text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          onClick={() => {
            setOpen(false);
            setError('');
          }}
          type="button"
          title="Close editor"
        >
          ✕
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="text-[10px] text-red-600 pl-1">{error}</div>
      )}
    </div>
  );
}
