import React from 'react';
import { Plus, X } from 'lucide-react';
import { MeasurementPair } from '../../domain/models/types';
import { calculateResistance } from '../../domain/calculations/scientificMath';
import { assessOhmTrial } from '../../features/intelligence/verification';
import { Tag } from '../feedback/Tag';

interface MeasureTableProps {
  measurements: MeasurementPair[];
  nominalOhm?: number;
  tolerancePercent?: number;
  onUpdate: (trialId: string, field: 'v' | 'i', value: string) => void;
  onAdd: () => void;
  onRemove: (trialId: string) => void;
}

export const MeasureTable: React.FC<MeasureTableProps> = ({
  measurements,
  nominalOhm,
  tolerancePercent = 5,
  onUpdate,
  onAdd,
  onRemove,
}) => {
  return (
    <div className="section">
      <div className="section-head">
        <div>
          <h2>Experimental observations</h2>
          <p className="small muted">
            Record observed values, not expected values. Resistance is calculated from the entered voltage and current.
            {nominalOhm !== undefined ? ` Evaluated against nominal ${nominalOhm} Ω (±${tolerancePercent}% tolerance).` : ''}
          </p>
        </div>
      </div>

      <div className="table-wrap">
        <table className="measure">
          <thead>
            <tr>
              <th style={{ width: '45px' }}>Trial</th>
              <th>Voltage (V)</th>
              <th>Current (mA)</th>
              <th style={{ width: '100px' }}>R (Ω)</th>
              {nominalOhm !== undefined && <th style={{ width: '140px' }}>Consistency</th>}
              <th style={{ width: '40px' }}></th>
            </tr>
          </thead>
          <tbody>
            {measurements.map((m, index) => {
              const calc = calculateResistance(m.v, m.i);
              const check = nominalOhm !== undefined
                ? assessOhmTrial(m.v, m.i, nominalOhm, tolerancePercent)
                : null;

              return (
                <tr key={m.id}>
                  <td className="mono">{String(index + 1).padStart(2, '0')}</td>
                  <td>
                    <input
                      type="number"
                      step="any"
                      aria-label={`Trial ${index + 1} voltage in volts`}
                      value={m.v}
                      onChange={(e) => onUpdate(m.id, 'v', e.target.value)}
                      placeholder="0.00"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      step="any"
                      aria-label={`Trial ${index + 1} current in milliamps`}
                      value={m.i}
                      onChange={(e) => onUpdate(m.id, 'i', e.target.value)}
                      placeholder="0.00"
                    />
                  </td>
                  <td className="mono" style={{ fontWeight: calc.isValid ? 500 : 400 }}>
                    {calc.displayValue}
                  </td>
                  {nominalOhm !== undefined && (
                    <td>
                      {check?.status === 'within_tolerance' && (
                        <Tag variant="ok">±{check.deviationPercent.toFixed(1)}%</Tag>
                      )}
                      {check?.status === 'outside_tolerance' && (
                        <Tag variant="warn">Dev {check.deviationPercent.toFixed(1)}%</Tag>
                      )}
                      {check?.status === 'review_required' && (
                        <Tag variant="error">Review</Tag>
                      )}
                      {(check?.status === 'incomplete' || check?.status === 'invalid') && (
                        <span className="small muted">—</span>
                      )}
                    </td>
                  )}
                  <td>
                    <button
                      className="iconbtn danger-text"
                      aria-label={`Remove trial ${index + 1}`}
                      onClick={() => onRemove(m.id)}
                    >
                      <X size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="btns" style={{ marginTop: '12px' }}>
        <button className="btn ghost" onClick={onAdd}>
          <Plus size={14} />
          <span>Add trial</span>
        </button>
      </div>
    </div>
  );
};
