import { useState, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useSystemStore } from '../../stores/systemStore.js';
import { useMapInteractionStore } from '../../stores/mapInteractionStore.js';
import type { SystemProfile, Technology } from '../../models/types.js';

type MimoConfig = '1x1' | '2x2' | '4x4';

interface SystemFormProps {
  onClose: () => void;
  editSystem?: SystemProfile; // When provided, form is in edit mode
}

interface FormState {
  name: string;
  technology: Technology;
  frequency_mhz: number;
  tx_power_dbm: number;
  antenna_gain_dbi: number;
  antenna_height_m: number;
  beamwidth_deg: number;
  azimuth_deg: number;
  isOmni: boolean;
  qhyst_db: number;
  sensitivity_dbm: number;
  additional_losses_db: number;
  // Advanced (stored as string to allow empty = undefined)
  mechanical_tilt_deg: string;
  electrical_tilt_deg: string;
  vertical_beamwidth_deg: string;
  cable_loss_db: string;
  bandwidth_mhz: string;
  mimo_config: MimoConfig | '';
  qrxlevmin_dbm: string;
  diversity_gain_db: string;
}

const DEFAULTS: FormState = {
  name: '',
  technology: '2G',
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
  // Advanced — empty means "not set"
  mechanical_tilt_deg: '',
  electrical_tilt_deg: '',
  vertical_beamwidth_deg: '',
  cable_loss_db: '',
  bandwidth_mhz: '',
  mimo_config: '',
  qrxlevmin_dbm: '',
  diversity_gain_db: '',
};

function buildInitialState(editSystem?: SystemProfile): FormState {
  if (!editSystem) return DEFAULTS;
  return {
    name: editSystem.name,
    technology: editSystem.technology,
    frequency_mhz: editSystem.frequency_mhz,
    tx_power_dbm: editSystem.tx_power_dbm,
    antenna_gain_dbi: editSystem.antenna_gain_dbi,
    antenna_height_m: editSystem.antenna_height_m,
    beamwidth_deg: editSystem.beamwidth_deg,
    azimuth_deg: editSystem.azimuth_deg ?? 0,
    isOmni: editSystem.beamwidth_deg === 360,
    qhyst_db: editSystem.qhyst_db,
    sensitivity_dbm: editSystem.sensitivity_dbm,
    additional_losses_db: editSystem.additional_losses_db,
    // Advanced — convert number|undefined to string (empty if undefined)
    mechanical_tilt_deg: editSystem.mechanical_tilt_deg != null ? String(editSystem.mechanical_tilt_deg) : '',
    electrical_tilt_deg: editSystem.electrical_tilt_deg != null ? String(editSystem.electrical_tilt_deg) : '',
    vertical_beamwidth_deg: editSystem.vertical_beamwidth_deg != null ? String(editSystem.vertical_beamwidth_deg) : '',
    cable_loss_db: editSystem.cable_loss_db != null ? String(editSystem.cable_loss_db) : '',
    bandwidth_mhz: editSystem.bandwidth_mhz != null ? String(editSystem.bandwidth_mhz) : '',
    mimo_config: editSystem.mimo_config ?? '',
    qrxlevmin_dbm: editSystem.qrxlevmin_dbm != null ? String(editSystem.qrxlevmin_dbm) : '',
    diversity_gain_db: editSystem.diversity_gain_db != null ? String(editSystem.diversity_gain_db) : '',
  };
}

/** Parse optional numeric field: empty string -> undefined, otherwise number */
function parseOptional(val: string): number | undefined {
  const trimmed = val.trim();
  if (trimmed === '') return undefined;
  const n = Number(trimmed);
  return isNaN(n) ? undefined : n;
}

/**
 * Compute bearing from point A to point B in degrees (0-360).
 * Uses the forward azimuth formula.
 */
function computeBearing(
  lat1Deg: number,
  lng1Deg: number,
  lat2Deg: number,
  lng2Deg: number,
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const lat1 = toRad(lat1Deg);
  const lat2 = toRad(lat2Deg);
  const dLng = toRad(lng2Deg - lng1Deg);

  const bearing =
    (Math.atan2(
      Math.sin(dLng) * Math.cos(lat2),
      Math.cos(lat1) * Math.sin(lat2) -
        Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng),
    ) *
      180) /
      Math.PI;

  return ((bearing % 360) + 360) % 360;
}

export function SystemForm({ onClose, editSystem }: SystemFormProps) {
  const isEditMode = editSystem !== undefined;

  const [form, setForm] = useState<FormState>(() => buildInitialState(editSystem));
  const [error, setError] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(() => {
    // Auto-open advanced section if editing a system that has any advanced params
    if (!editSystem) return false;
    return (
      editSystem.mechanical_tilt_deg != null ||
      editSystem.electrical_tilt_deg != null ||
      editSystem.vertical_beamwidth_deg != null ||
      editSystem.cable_loss_db != null ||
      editSystem.bandwidth_mhz != null ||
      editSystem.mimo_config != null ||
      editSystem.qrxlevmin_dbm != null ||
      editSystem.diversity_gain_db != null
    );
  });

  const addSystem = useSystemStore((s) => s.addSystem);
  const selectSystem = useSystemStore((s) => s.selectSystem);

  const deploymentPoint = useMapInteractionStore((s) => s.deploymentPoint);
  const targetPoint = useMapInteractionStore((s) => s.targetPoint);

  // Compute auto-azimuth from deployment to target
  const autoBearing = useMemo(() => {
    if (!deploymentPoint || !targetPoint) return null;
    const b = computeBearing(
      deploymentPoint.lat,
      deploymentPoint.lng,
      targetPoint.lat,
      targetPoint.lng,
    );
    return Math.round(b);
  }, [deploymentPoint, targetPoint]);

  const set = (field: keyof FormState, value: string | number | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = () => {
    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }

    // Build the advanced optional fields
    const advancedFields: Partial<SystemProfile> = {};
    const mechTilt = parseOptional(form.mechanical_tilt_deg);
    if (mechTilt !== undefined) advancedFields.mechanical_tilt_deg = mechTilt;
    const elecTilt = parseOptional(form.electrical_tilt_deg);
    if (elecTilt !== undefined) advancedFields.electrical_tilt_deg = elecTilt;
    const vertBw = parseOptional(form.vertical_beamwidth_deg);
    if (vertBw !== undefined) advancedFields.vertical_beamwidth_deg = vertBw;
    const cableLoss = parseOptional(form.cable_loss_db);
    if (cableLoss !== undefined) advancedFields.cable_loss_db = cableLoss;
    const bwMhz = parseOptional(form.bandwidth_mhz);
    if (bwMhz !== undefined) advancedFields.bandwidth_mhz = bwMhz;
    if (form.mimo_config !== '') advancedFields.mimo_config = form.mimo_config;
    const qrx = parseOptional(form.qrxlevmin_dbm);
    if (qrx !== undefined) advancedFields.qrxlevmin_dbm = qrx;
    const divGain = parseOptional(form.diversity_gain_db);
    if (divGain !== undefined) advancedFields.diversity_gain_db = divGain;

    if (isEditMode) {
      // Edit mode: update existing system
      const updates: Partial<SystemProfile> = {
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
        ...advancedFields,
      };
      useSystemStore.getState().updateSystem(editSystem.system_id, updates);
      onClose();
    } else {
      // Add mode: create new system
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
        ...advancedFields,
      };

      addSystem(system);
      selectSystem(systemId);
      onClose();
    }
  };

  return (
    <div className="border border-green-200 rounded p-2 space-y-2 bg-green-50/50">
      <div className="text-xs font-medium text-slate-600">
        {isEditMode ? `Edit: ${editSystem.name}` : 'New System'}
      </div>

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
        onChange={(e) => {
          set('name', e.target.value);
          setError('');
        }}
      />

      {/* Technology / Frequency */}
      <div className="grid grid-cols-2 gap-1">
        <label className="text-[10px] text-slate-500">
          Technology
          <select
            className="w-full text-xs border border-slate-200 rounded px-1 py-0.5 mt-0.5"
            value={form.technology}
            onChange={(e) => set('technology', e.target.value as Technology)}
          >
            <option value="2G">2G</option>
            <option value="3G">3G</option>
            <option value="4G">4G</option>
            <option value="5G">5G</option>
          </select>
        </label>
        <NumField
          label="Freq (MHz)"
          value={form.frequency_mhz}
          onChange={(v) => set('frequency_mhz', v)}
        />
      </div>

      {/* TX Power / Antenna Gain */}
      <div className="grid grid-cols-2 gap-1">
        <NumField
          label="TX Power (dBm)"
          value={form.tx_power_dbm}
          onChange={(v) => set('tx_power_dbm', v)}
        />
        <NumField
          label="Ant Gain (dBi)"
          value={form.antenna_gain_dbi}
          onChange={(v) => set('antenna_gain_dbi', v)}
        />
      </div>

      {/* Antenna Height / Beamwidth */}
      <div className="grid grid-cols-2 gap-1">
        <NumField
          label="Ant Height (m)"
          value={form.antenna_height_m}
          onChange={(v) => set('antenna_height_m', v)}
          step={0.5}
        />
        {!form.isOmni && (
          <NumField
            label="Beamwidth (deg)"
            value={form.beamwidth_deg}
            onChange={(v) => set('beamwidth_deg', v)}
          />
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
            <NumField
              label="Azimuth (deg)"
              value={form.azimuth_deg}
              onChange={(v) => set('azimuth_deg', v)}
            />
            {/* Auto-azimuth suggestion */}
            {autoBearing !== null && (
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[10px] text-slate-400">
                  Auto: {autoBearing}&deg;
                </span>
                <button
                  type="button"
                  className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 hover:bg-blue-100"
                  onClick={() => set('azimuth_deg', autoBearing)}
                >
                  Use auto
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Qhyst / Sensitivity */}
      <div className="grid grid-cols-2 gap-1">
        <NumField
          label="Qhyst (dB)"
          value={form.qhyst_db}
          onChange={(v) => set('qhyst_db', v)}
        />
        <NumField
          label="Sensitivity (dBm)"
          value={form.sensitivity_dbm}
          onChange={(v) => set('sensitivity_dbm', v)}
        />
      </div>

      {/* Additional Losses */}
      <NumField
        label="Additional Losses (dB)"
        value={form.additional_losses_db}
        onChange={(v) => set('additional_losses_db', v)}
      />

      {/* Advanced Settings Collapsible */}
      <div className="border-t border-slate-200 pt-1">
        <button
          type="button"
          className="text-[10px] text-slate-500 hover:text-slate-700 font-medium flex items-center gap-1"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          Advanced Settings {showAdvanced ? '\u25BE' : '\u25B8'}
        </button>

        {showAdvanced && (
          <div className="mt-1 space-y-1 pl-1 border-l-2 border-slate-100">
            <div className="grid grid-cols-2 gap-1">
              <OptionalNumField
                label="Mech Tilt (deg)"
                value={form.mechanical_tilt_deg}
                onChange={(v) => set('mechanical_tilt_deg', v)}
              />
              <OptionalNumField
                label="Elec Tilt (deg)"
                value={form.electrical_tilt_deg}
                onChange={(v) => set('electrical_tilt_deg', v)}
              />
            </div>
            <div className="grid grid-cols-2 gap-1">
              <OptionalNumField
                label="Vert Beamwidth (deg)"
                value={form.vertical_beamwidth_deg}
                onChange={(v) => set('vertical_beamwidth_deg', v)}
              />
              <OptionalNumField
                label="Cable Loss (dB)"
                value={form.cable_loss_db}
                onChange={(v) => set('cable_loss_db', v)}
              />
            </div>
            <div className="grid grid-cols-2 gap-1">
              <OptionalNumField
                label="Bandwidth (MHz)"
                value={form.bandwidth_mhz}
                onChange={(v) => set('bandwidth_mhz', v)}
              />
              <label className="text-[10px] text-slate-500">
                MIMO Config
                <select
                  className="w-full text-xs border border-slate-200 rounded px-1 py-0.5 mt-0.5"
                  value={form.mimo_config}
                  onChange={(e) => set('mimo_config', e.target.value)}
                >
                  <option value="">Not set</option>
                  <option value="1x1">1x1</option>
                  <option value="2x2">2x2</option>
                  <option value="4x4">4x4</option>
                </select>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-1">
              <OptionalNumField
                label="Qrxlevmin (dBm)"
                value={form.qrxlevmin_dbm}
                onChange={(v) => set('qrxlevmin_dbm', v)}
              />
              <OptionalNumField
                label="Diversity Gain (dB)"
                value={form.diversity_gain_db}
                onChange={(v) => set('diversity_gain_db', v)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Buttons */}
      <div className="flex gap-1 pt-1">
        <button
          className="flex-1 px-2 py-1.5 rounded text-xs font-medium bg-green-600 text-white hover:bg-green-700"
          onClick={handleSubmit}
        >
          {isEditMode ? 'Save Changes' : 'Add System'}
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

// --- Helper Components ---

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

function OptionalNumField({
  label,
  value,
  onChange,
  step = 1,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  step?: number;
}) {
  return (
    <label className="text-[10px] text-slate-500">
      {label}
      <input
        type="number"
        step={step}
        className="w-full text-xs border border-slate-200 rounded px-1 py-0.5 mt-0.5"
        placeholder="Not set"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
