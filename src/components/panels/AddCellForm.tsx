import { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useCellStore } from '../../stores/cellStore.js';
import { TECHNOLOGY_DEFAULTS } from '../../constants/technologyDefaults.js';
import type { Cell, Technology, NetworkOperator } from '../../models/types.js';

interface AddCellFormProps {
  onClose: () => void;
}

const DEFAULT_TECH: Technology = '4G';

const INITIAL_FORM = {
  name: '',
  latitude: 32.0741,
  longitude: 34.7922,
  network: 'Cellcom' as NetworkOperator,
  technology: DEFAULT_TECH as Technology,
  frequency_mhz: TECHNOLOGY_DEFAULTS[DEFAULT_TECH].frequency_mhz,
  antenna_height_m: 35,
  tx_power_dbm: TECHNOLOGY_DEFAULTS[DEFAULT_TECH].tx_power_dbm,
  antenna_gain_dbi: TECHNOLOGY_DEFAULTS[DEFAULT_TECH].antenna_gain_dbi,
  mechanical_tilt: 2,
  electrical_tilt: 4,
  qhyst_db: TECHNOLOGY_DEFAULTS[DEFAULT_TECH].qhyst_db,
  qrxlevmin_dbm: TECHNOLOGY_DEFAULTS[DEFAULT_TECH].qrxlevmin_dbm,
};

/** Fields that get auto-updated when switching technology */
type TechDependentField = 'frequency_mhz' | 'tx_power_dbm' | 'antenna_gain_dbi' | 'qhyst_db' | 'qrxlevmin_dbm';

export function AddCellForm({ onClose }: AddCellFormProps) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [touchedFields, setTouchedFields] = useState<Set<TechDependentField>>(new Set());
  const addCell = useCellStore((s) => s.addCell);

  const set = useCallback((field: string, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError('');
  }, []);

  /** Mark a tech-dependent field as manually touched */
  const setWithTouch = useCallback((field: TechDependentField, value: number) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setTouchedFields((prev) => new Set(prev).add(field));
    setError('');
  }, []);

  /** When technology changes, update untouched fields to new defaults */
  const handleTechnologyChange = useCallback((newTech: Technology) => {
    const profile = TECHNOLOGY_DEFAULTS[newTech];
    setForm((prev) => {
      const updated = { ...prev, technology: newTech };
      const techFields: TechDependentField[] = [
        'frequency_mhz', 'tx_power_dbm', 'antenna_gain_dbi', 'qhyst_db', 'qrxlevmin_dbm',
      ];
      for (const field of techFields) {
        if (!touchedFields.has(field)) {
          (updated as Record<string, unknown>)[field] = profile[field];
        }
      }
      return updated;
    });
  }, [touchedFields]);

  const handleSubmit = () => {
    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }
    if (form.latitude < -90 || form.latitude > 90) {
      setError('Latitude must be -90 to 90');
      return;
    }
    if (form.longitude < -180 || form.longitude > 180) {
      setError('Longitude must be -180 to 180');
      return;
    }

    const profile = TECHNOLOGY_DEFAULTS[form.technology];
    const cellId = uuidv4();
    const cell: Cell = {
      cell_id: cellId,
      name: form.name.trim(),
      latitude: form.latitude,
      longitude: form.longitude,
      network: form.network,
      technology: form.technology,
      frequency_mhz: form.frequency_mhz,
      antenna_height_m: form.antenna_height_m,
      tx_power_dbm: form.tx_power_dbm,
      antenna_gain_dbi: form.antenna_gain_dbi,
      mechanical_tilt: form.mechanical_tilt,
      electrical_tilt: form.electrical_tilt,
      qhyst_db: profile.usesQhyst ? form.qhyst_db : 0,
      qrxlevmin_dbm: form.qrxlevmin_dbm,
      sectors: [0, 120, 240].map((az, i) => ({
        sector_id: `${cellId}-S${i + 1}`,
        azimuth_deg: az,
        beamwidth_deg: 65,
        vertical_beamwidth_deg: 7,
      })),
    };

    addCell(cell);
    onClose();
  };

  const showQhyst = TECHNOLOGY_DEFAULTS[form.technology].usesQhyst;

  return (
    <div className="border border-green-200 rounded p-2 space-y-2 bg-green-50/50">
      <div className="text-xs font-medium text-slate-600">New Cell</div>

      {error && (
        <div className="text-[10px] text-red-600 bg-red-50 rounded px-2 py-1">
          {error}
        </div>
      )}

      {/* Name */}
      <input
        className="w-full text-xs border border-slate-200 rounded px-2 py-1"
        placeholder="Cell name"
        value={form.name}
        onChange={(e) => set('name', e.target.value)}
      />

      {/* Lat / Lng */}
      <div className="grid grid-cols-2 gap-1">
        <NumField label="Lat" value={form.latitude} onChange={(v) => set('latitude', v)} step={0.0001} />
        <NumField label="Lng" value={form.longitude} onChange={(v) => set('longitude', v)} step={0.0001} />
      </div>

      {/* Network / Technology */}
      <div className="grid grid-cols-2 gap-1">
        <label className="text-[10px] text-slate-500">
          Network
          <select
            className="w-full text-xs border border-slate-200 rounded px-1 py-0.5 mt-0.5"
            value={form.network}
            onChange={(e) => set('network', e.target.value)}
          >
            <option value="Cellcom">Cellcom</option>
            <option value="Partner">Partner</option>
            <option value="Pelephone">Pelephone</option>
            <option value="Other">Other</option>
          </select>
        </label>
        <label className="text-[10px] text-slate-500">
          Technology
          <select
            className="w-full text-xs border border-slate-200 rounded px-1 py-0.5 mt-0.5"
            value={form.technology}
            onChange={(e) => handleTechnologyChange(e.target.value as Technology)}
          >
            <option value="2G">2G</option>
            <option value="3G">3G</option>
            <option value="4G">4G</option>
            <option value="5G">5G</option>
          </select>
        </label>
      </div>

      {/* Frequency / Antenna Height */}
      <div className="grid grid-cols-2 gap-1">
        <NumField label="Freq (MHz)" value={form.frequency_mhz} onChange={(v) => setWithTouch('frequency_mhz', v)} />
        <NumField label="Ant Height (m)" value={form.antenna_height_m} onChange={(v) => set('antenna_height_m', v)} />
      </div>

      {/* TX Power / Antenna Gain */}
      <div className="grid grid-cols-2 gap-1">
        <NumField label="TX Power (dBm)" value={form.tx_power_dbm} onChange={(v) => setWithTouch('tx_power_dbm', v)} />
        <NumField label="Ant Gain (dBi)" value={form.antenna_gain_dbi} onChange={(v) => setWithTouch('antenna_gain_dbi', v)} />
      </div>

      {/* Tilts */}
      <div className="grid grid-cols-2 gap-1">
        <NumField label="Mech Tilt" value={form.mechanical_tilt} onChange={(v) => set('mechanical_tilt', v)} />
        <NumField label="Elec Tilt" value={form.electrical_tilt} onChange={(v) => set('electrical_tilt', v)} />
      </div>

      {/* Qhyst (conditional) / Qrxlevmin */}
      <div className={`grid ${showQhyst ? 'grid-cols-2' : 'grid-cols-1'} gap-1`}>
        {showQhyst && (
          <NumField label="Qhyst (dB)" value={form.qhyst_db} onChange={(v) => setWithTouch('qhyst_db', v)} />
        )}
        <NumField label="Qrxlevmin (dBm)" value={form.qrxlevmin_dbm} onChange={(v) => setWithTouch('qrxlevmin_dbm', v)} />
      </div>

      {/* Buttons */}
      <div className="flex gap-1 pt-1">
        <button
          className="flex-1 px-2 py-1.5 rounded text-xs font-medium bg-green-600 text-white hover:bg-green-700"
          onClick={handleSubmit}
        >
          Add Cell
        </button>
        <button
          className="flex-1 px-2 py-1.5 rounded text-xs font-medium bg-slate-100 text-slate-600 hover:bg-slate-200"
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function NumField({
  label,
  value,
  onChange,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
}) {
  return (
    <label className="text-[10px] text-slate-500">
      {label}
      <input
        type="number"
        step={step}
        className="w-full text-xs border border-slate-200 rounded px-1 py-0.5 mt-0.5"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
