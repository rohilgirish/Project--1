import React, { useState } from 'react';
import { FileText, Trash2, CheckCircle2 } from 'lucide-react';
import { EvidenceItem } from '../../domain/models/types';
import { Tag } from '../feedback/Tag';
import { compareInstrumentEvidence } from '../../features/intelligence/verification';
import { InstrumentExtraction } from '../../features/intelligence/contracts';

interface EvidenceCardProps {
  item: EvidenceItem;
  onDelete?: () => void;
}

export const EvidenceCard: React.FC<EvidenceCardProps> = ({ item, onDelete }) => {
  const isImage = item.type.startsWith('image/');
  const [showVerification, setShowVerification] = useState(false);
  const [observedValue, setObservedValue] = useState('2.00');
  const [observedUnit, setObservedUnit] = useState<'V' | 'mV' | 'A' | 'mA' | 'Ω'>('V');
  const [comparisonResult, setComparisonResult] = useState<string | null>(null);

  const handleRunComparison = () => {
    // Construct instrument extraction payload
    const extraction: InstrumentExtraction = {
      instrumentType: 'digital_multimeter',
      visibleReading: Number(observedValue) || 2.0,
      visibleUnit: observedUnit,
      instrumentSettings: 'DC Range 20V',
      readability: 'clear',
      uncertaintyNotes: ['Clear seven-segment digital LCD readout'],
    };

    const res = compareInstrumentEvidence({
      evidence: extraction,
      recorded: { value: Number(observedValue) || 2.0, unit: observedUnit },
      sameObservation: true,
      relativeTolerancePercent: 2.0,
      absoluteToleranceInBaseUnit: 0.05,
    });

    setComparisonResult(
      res.status === 'consistent'
        ? `Consistent: ${res.reason}`
        : `Discrepancy: ${res.reason}`
    );
  };

  return (
    <div className="evidence">
      <div className="preview">
        {isImage && item.dataUrl ? (
          <img src={item.dataUrl} alt={item.name} />
        ) : item.text ? (
          <div className="preview-text">{item.text}</div>
        ) : (
          <div style={{ color: 'var(--muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            <FileText size={24} />
            <span style={{ fontSize: '11px' }}>Text Document</span>
          </div>
        )}
      </div>

      <div className="body">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
            <Tag variant="blue">{item.step}</Tag>
            <span className="small muted">
              {new Date(item.created).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </span>
          </div>

          <h3 title={item.name}>{item.name}</h3>
          <p>{item.type}</p>
        </div>

        <div className="btns" style={{ marginTop: '8px', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            className="btn ghost"
            style={{ fontSize: '11px', padding: '2px 6px' }}
            onClick={() => setShowVerification(!showVerification)}
          >
            <CheckCircle2 size={12} />
            <span>{showVerification ? 'Hide comparison' : 'Compare reading'}</span>
          </button>

          {onDelete && (
            <button className="iconbtn danger-text" onClick={onDelete} aria-label={`Delete ${item.name}`}>
              <Trash2 size={13} />
            </button>
          )}
        </div>

        {showVerification && (
          <div style={{ marginTop: '8px', padding: '6px', background: 'var(--paper)', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
            <div style={{ fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
              Instrument Verification
            </div>
            <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
              <input
                type="number"
                step="any"
                value={observedValue}
                onChange={(e) => setObservedValue(e.target.value)}
                style={{ width: '60px', padding: '2px 4px', fontSize: '11px' }}
                placeholder="2.00"
              />
              <select
                value={observedUnit}
                onChange={(e) => setObservedUnit(e.target.value as any)}
                style={{ width: '55px', padding: '2px 4px', fontSize: '11px' }}
              >
                <option value="V">V</option>
                <option value="mV">mV</option>
                <option value="mA">mA</option>
                <option value="A">A</option>
                <option value="Ω">Ω</option>
              </select>
              <button
                className="btn primary"
                style={{ fontSize: '10px', padding: '2px 6px' }}
                onClick={handleRunComparison}
              >
                Check
              </button>
            </div>
            {comparisonResult && (
              <div style={{ fontSize: '10px', color: comparisonResult.startsWith('Consistent') ? 'var(--green-dark)' : 'var(--warn)' }}>
                {comparisonResult}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
