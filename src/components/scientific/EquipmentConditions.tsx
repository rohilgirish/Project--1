import React from 'react';
import { Paperclip, Save } from 'lucide-react';

interface EquipmentConditionsProps {
  resistor: string;
  settings: string;
  notes: string;
  nominalHint: number;
  onUpdate: (field: 'resistor' | 'settings' | 'notes', value: string) => void;
  onSave: () => void;
  onAttachEvidence: () => void;
}

export const EquipmentConditions: React.FC<EquipmentConditionsProps> = ({
  resistor,
  settings,
  notes,
  nominalHint,
  onUpdate,
  onSave,
  onAttachEvidence,
}) => {
  return (
    <div className="section">
      <div className="section-head">
        <h2>Equipment and conditions</h2>
      </div>

      <div className="grid2">
        <div className="field">
          <label htmlFor="input-resistor">Nominal resistance (Ω)</label>
          <input
            id="input-resistor"
            type="number"
            step="any"
            value={resistor}
            onChange={(e) => onUpdate('resistor', e.target.value)}
            placeholder={String(nominalHint)}
          />
          <small>Reference value from the resistor record.</small>
        </div>

        <div className="field">
          <label htmlFor="input-settings">Instrument configuration</label>
          <input
            id="input-settings"
            type="text"
            value={settings}
            onChange={(e) => onUpdate('settings', e.target.value)}
            placeholder="e.g. Multimeter 20V DC, 200mA range"
          />
          <small>Operating range, scale factor, and meter settings.</small>
        </div>
      </div>

      <div className="field">
        <label htmlFor="input-notes">Observation notes</label>
        <textarea
          id="input-notes"
          value={notes}
          onChange={(e) => onUpdate('notes', e.target.value)}
          placeholder="Bench record notes, ambient temperature, equipment serial numbers..."
        />
      </div>

      <div className="btns">
        <button className="btn primary" onClick={onSave}>
          <Save size={14} />
          <span>Save observations</span>
        </button>

        <button className="btn ghost" onClick={onAttachEvidence}>
          <Paperclip size={14} />
          <span>Attach evidence</span>
        </button>
      </div>
    </div>
  );
};
