import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useSystemStore } from '../../stores/systemStore.js';
import type { SystemProfile, Technology } from '../../models/types.js';

interface AddSystemFormProps {
  onClose: () => void;
}

const DEFAULTS = {
  name: '',
  technology: '2G' as Technology,
  frequency_mhz: 900,
  tx_power_dbm: 37,
  antenna_gain_dbi: 6,
  antenna_height_m: 2,
  beamwidth_deg: 360,
  azimuth_deg: 0,
  isOmni: true,
  qhyst_db: 6,
  sensitivity_dbm: -105,
  additional_losses_db: 3,
};

export function AddSystemForm({ onClose }: AddSystemFormProps) {
  const [form, setForm] = useState(DEFAULTS);
  const [error, setError] = useState('');
  const addSystem = useSystemStore((s) => s.addSystem);
  const selectSystem = useSystemStore((s) => s.selectSystem);

  const set = (field: string, value: string | number | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = () => {
    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }

    const systemId = uuidv4();
    const system: SystemProfile = {
      system_id: systemId,
      name: form.name.trim(),
      technology: form.technology,
      frequency_mhz: form.frequency_mhz,
      tx_power_dbm: form.tx_power_dbm,
      antenna_gain_dbi: form.antenna_gain_dbi,
      antenna_height_m: form.antenna_height_m,
      beamwidth_deg: form.isOmni ? 360 : form.beamwidth_deg,
      azimuth_deg: form.isOmni ? null : form.azimuth_deg,
      qhyst_db: form.qhyst_db,
      sensitivity_dbm: form.sensitivity_dbm,
      additional_losses_db: form.additional_losses_db,
    };

    addSystem(system);
    selectSystem(systemId);
    onClose();
  };

  return (
    <div className="border border-green-200 rounded p-2 space-y-2 bg-green-50/50">
      <div className="text-xs font-medium text-slate-600">New System</div>

      {error && (
        <div className="text-[10px] text-red-600 bg-red-50 rounded px-2 py-1">
          {error}
        </div>
      )}

      {/* Name */}
      <input
        className="w-full text-xs border border-slate-200 rounded px-2 py-1"
        placeholder="System name"
        value={form.name}
        onChange={(e) => { set('name', e.target.value); setError(''); }}
      />

      {/* Technology / Frequency */}
      <div className="grid grid-cols-2 gap-1">
        <label className="text-[10px] text-slate-500">
          Technology
          <select
            className="w-full text-xs border border-slate-200 rounded px-1 py-0.5 mt-0.5"
            value={form.technology}
            onChange={(e) => set('technology', e.target.value)}
          >
            <option value="2G">2G</option>
            <option value="3G">3G</option>
            <option value="4G">4G</option>
            <option value="5G">5G</option>
          </select>
        </label>
        <NumField label="Freq (MHz)" value={form.frequency_mhz} onChange={(v) => set('frequency_mhz', v)} />
      </div>

      {/* TX Power / Antenna Gain */}
      <div className="grid grid-cols-2 gap-1">
        <NumField label="TX Power (dBm)" value={form.tx_power_dbm} onChange={(v) => set('tx_power_dbm', v)} />
        <NumField label="Ant Gain (dBi)" value={form.antenna_gain_dbi} onChange={(v) => set('antenna_gain_dbi', v)} />
      </div>

      {/* Antenna Height / Beamwidth */}
      <div className="grid grid-cols-2 gap-1">
        <NumField label="Ant Height (m)" value={form.antenna_height_m} onChange={(v) => set('antenna_height_m', v)} step={0.5} />
        {!form.isOmni && (
          <NumField label="Beamwidth (°)" value={form.beamwidth_deg} onChange={(v) => set('beamwidth_deg', v)} />
        )}
      </div>

      {/* Omni / Azimuth */}
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1 text-[10px] text-slate-500">
          <input
            type="checkbox"
            checked={form.isOmni}
            onChange={(e) => set('isOmni', e.target.checked)}
            className="accent-green-600"
          />
          Omni
        </label>
        {!form.isOmni && (
          <div className="flex-1">
            <NumField label="Azimuth (°)" value={form.azimuth_deg} onChange={(v) => set('azimuth_deg', v)} />
          </div>
        )}
      </div>

      {/* Qhyst / Sensitivity */}
      <div className="grid grid-cols-2 gap-1">
        <NumField label="Qhyst (dB)" value={form.qhyst_db} onChange={(v) => set('qhyst_db', v)} />
        <NumField label="Sensitivity (dBm)" value={form.sensitivity_dbm} onChange={(v) => set('sensitivity_dbm', v)} />
      </div>

      {/* Additional Losses */}
      <NumField label="Additional Losses (dB)" value={form.additional_losses_db} onChange={(v) => set('additional_losses_db', v)} />

      {/* Buttons */}
      <div className="flex gap-1 pt-1">
        <button
          className="flex-1 px-2 py-1.5 rounded text-xs font-medium bg-green-600 text-white hover:bg-green-700"
          onClick={handleSubmit}
        >
          Add System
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
