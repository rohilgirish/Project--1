import React, { useState } from 'react';
import { FileText, Trash2, Camera, CheckCircle2, AlertTriangle, Download } from 'lucide-react';
import { EvidenceItem } from '../../domain/models/types';
import { Tag } from '../feedback/Tag';
import { useWorkspace } from '../../state/WorkspaceContext';
import {
  executeInference,
  checkPromptApiMultimodalAvailability,
  initializeOnDeviceModel,
} from '../../services/ai/aiGateway';
import { instrumentExtractionPrompt } from '../../features/intelligence/prompts';
import { parseModelJson, InstrumentExtraction, InstrumentExtractionSchema, MeasurementUnit } from '../../features/intelligence/contracts';
import { compareInstrumentEvidence } from '../../features/intelligence/verification';

interface EvidenceCardProps {
  item: EvidenceItem & { runId?: string };
  runId?: string;
  onDelete?: () => void;
}

export const EvidenceCard: React.FC<EvidenceCardProps> = ({ item, runId, onDelete }) => {
  const { firebase, showToast, getRun, updateRun } = useWorkspace();
  const effectiveRunId = runId || item.runId;
  const isImage = item.type.startsWith('image/');

  // Multimodal extraction state initialized from persisted item.extracted if present
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState<InstrumentExtraction | null>(item.extracted || null);
  const [extractionBlockedNote, setExtractionBlockedNote] = useState<string | null>(null);
  const [isInitializingModel, setIsInitializingModel] = useState(false);

  // Independent Comparison state
  const [showComparison, setShowComparison] = useState(false);
  const [comparisonMode, setComparisonMode] = useState<'extracted' | 'manual'>('extracted');
  const [recordedValue, setRecordedValue] = useState('');
  const [recordedUnit, setRecordedUnit] = useState<MeasurementUnit>('V');
  const [manualBenchValue, setManualBenchValue] = useState('');
  const [manualBenchUnit, setManualBenchUnit] = useState<MeasurementUnit>('V');
  const [relTolerancePercent, setRelTolerancePercent] = useState('2.0');
  const [absToleranceBase, setAbsToleranceBase] = useState('0.05');
  const [sameObservation, setSameObservation] = useState(false);
  const [comparisonVerdict, setComparisonVerdict] = useState<{
    status: 'consistent' | 'discrepancy' | 'review_required';
    reason: string;
    absoluteDifference?: number;
    allowedDifference?: number;
  } | null>(null);

  // Trigger genuine on-device multimodal extraction
  const handleAnalyzePhoto = async () => {
    setExtractionBlockedNote(null);
    setExtractedData(null);
    setComparisonVerdict(null);
    setIsExtracting(true);

    try {
      const ready = await checkPromptApiMultimodalAvailability();
      if (ready.availability !== 'available') {
        setExtractionBlockedNote(
          `On-device multimodal extraction is blocked (${ready.availability}): ${ready.notes}. Gemini Nano multimodal flags required.`
        );
        setIsExtracting(false);
        return;
      }

      if (!item.dataUrl) {
        setExtractionBlockedNote('No photograph image data URL available for analysis.');
        setIsExtracting(false);
        return;
      }

      // Extract raw base64 data
      const commaIdx = item.dataUrl.indexOf(',');
      const base64Data = commaIdx !== -1 ? item.dataUrl.substring(commaIdx + 1) : item.dataUrl;

      const multimodalContent = [
        instrumentExtractionPrompt,
        {
          inlineData: {
            mimeType: item.type || 'image/png',
            data: base64Data,
          },
        },
      ];

      const res = await executeInference(
        firebase,
        multimodalContent,
        'ONLY_ON_DEVICE',
        undefined,
        'private_raw_data'
      );

      if (!res.success) {
        setExtractionBlockedNote(`Inference blocked: ${res.error}`);
        setIsExtracting(false);
        return;
      }

      const parsed = parseModelJson(InstrumentExtractionSchema, res.text);
      if (parsed.ok) {
        setExtractedData(parsed.value);
        showToast(`Extracted instrument: ${parsed.value.instrumentType}`);

        // Persist extracted data to evidence item in run if run is available
        if (effectiveRunId) {
          const currentRun = getRun(effectiveRunId);
          if (currentRun) {
            const updatedEvidence = currentRun.evidence.map((ev) =>
              ev.id === item.id ? { ...ev, extracted: parsed.value } : ev
            );
            updateRun({ ...currentRun, evidence: updatedEvidence });
          }
        }
      } else {
        setExtractionBlockedNote(`Extraction validation failed: ${parsed.error}`);
      }
    } catch (err: any) {
      setExtractionBlockedNote(`Error during analysis: ${err?.message || err}`);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleInitializeDeviceModel = async () => {
    setIsInitializingModel(true);
    try {
      const res = await initializeOnDeviceModel(firebase, undefined, true);
      if (res.success) {
        showToast('On-device model initialized successfully.');
        setExtractionBlockedNote(null);
      } else {
        showToast(`Model init failed: ${res.error}`);
      }
    } finally {
      setIsInitializingModel(false);
    }
  };

  const handleRunComparison = () => {
    setComparisonVerdict(null);

    // Validate relative and absolute tolerances
    const relTol = Number(relTolerancePercent);
    const absTol = Number(absToleranceBase);
    if (!relTolerancePercent.trim() || !Number.isFinite(relTol) || relTol < 0) {
      setComparisonVerdict({
        status: 'review_required',
        reason: 'Enter a valid non-negative relative tolerance percentage.',
      });
      return;
    }
    if (!absToleranceBase.trim() || !Number.isFinite(absTol) || absTol < 0) {
      setComparisonVerdict({
        status: 'review_required',
        reason: 'Enter a valid non-negative absolute tolerance value.',
      });
      return;
    }

    if (comparisonMode === 'extracted') {
      if (!extractedData) {
        setComparisonVerdict({
          status: 'review_required',
          reason: 'Execute photo extraction first or switch to manual comparison mode.',
        });
        return;
      }

      const parsedVal = Number(recordedValue);
      if (!recordedValue.trim() || !Number.isFinite(parsedVal)) {
        setComparisonVerdict({
          status: 'review_required',
          reason: 'Enter a valid numeric recorded trial observation (blank inputs are not accepted).',
        });
        return;
      }

      const res = compareInstrumentEvidence({
        evidence: extractedData,
        recorded: { value: parsedVal, unit: recordedUnit },
        sameObservation,
        relativeTolerancePercent: relTol,
        absoluteToleranceInBaseUnit: absTol,
      });

      setComparisonVerdict(res);
    } else {
      // Explicitly labeled Manual comparison between two independent values
      const val1 = Number(recordedValue);
      const val2 = Number(manualBenchValue);
      if (!recordedValue.trim() || !manualBenchValue.trim() || !Number.isFinite(val1) || !Number.isFinite(val2)) {
        setComparisonVerdict({
          status: 'review_required',
          reason: 'Enter two valid numeric readings to compare manually (blank inputs are not accepted).',
        });
        return;
      }

      const syntheticEvidence: InstrumentExtraction = {
        instrumentType: 'digital_multimeter',
        visibleReading: val2,
        visibleUnit: manualBenchUnit,
        instrumentSettings: null,
        readability: 'clear',
        uncertaintyNotes: ['Manual benchmark observation entered by researcher'],
      };

      const res = compareInstrumentEvidence({
        evidence: syntheticEvidence,
        recorded: { value: val1, unit: recordedUnit },
        sameObservation,
        relativeTolerancePercent: relTol,
        absoluteToleranceInBaseUnit: absTol,
      });

      setComparisonVerdict(res);
    }
  };

  const handlePersistFinding = () => {
    if (!effectiveRunId || !comparisonVerdict) return;
    const currentRun = getRun(effectiveRunId);
    if (!currentRun) return;

    const findingId = `disc-${item.id}`;
    const existing = currentRun.findings.find((f) => f.id === findingId);
    const updatedFindings = existing
      ? currentRun.findings.map((f) =>
          f.id === findingId ? { ...f, detail: comparisonVerdict.reason, status: 'Open' as const } : f
        )
      : [
          ...currentRun.findings,
          {
            id: findingId,
            step: item.step || 'S4',
            title: `Evidence Discrepancy (${item.name || item.id})`,
            detail: comparisonVerdict.reason,
            status: 'Open' as const,
            source: 'AI semantic check' as const,
            evidenceIds: [item.id],
          },
        ];
    updateRun({ ...currentRun, findings: updatedFindings });
    showToast(`Persisted discrepancy finding for ${item.id}`);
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

        {/* Multimodal Analysis Actions */}
        {isImage && (
          <div style={{ marginTop: '8px' }}>
            <button
              className="btn ghost"
              style={{ fontSize: '11px', padding: '3px 8px', width: '100%', justifyContent: 'center' }}
              onClick={handleAnalyzePhoto}
              disabled={isExtracting}
            >
              <Camera size={12} />
              <span>{isExtracting ? 'Analyzing photo...' : 'Analyze with On-Device AI'}</span>
            </button>

            {extractionBlockedNote && (
              <div
                className="callout"
                style={{
                  background: 'var(--warn-bg)',
                  borderColor: 'var(--warn)',
                  padding: '6px 8px',
                  marginTop: '6px',
                  fontSize: '11px',
                }}
              >
                <div style={{ color: 'var(--warn)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertTriangle size={12} />
                  <span>Honest Blocked State</span>
                </div>
                <p style={{ marginTop: '2px', color: 'var(--ink)' }}>{extractionBlockedNote}</p>
                <button
                  className="btn ghost"
                  style={{ fontSize: '10px', padding: '2px 6px', marginTop: '4px' }}
                  onClick={handleInitializeDeviceModel}
                  disabled={isInitializingModel}
                >
                  {isInitializingModel ? 'Initializing...' : 'Initialize / Download Model'}
                </button>
              </div>
            )}

            {extractedData && (
              <div
                style={{
                  marginTop: '6px',
                  padding: '6px',
                  background: 'var(--paper)',
                  borderRadius: 'var(--radius)',
                  fontSize: '11px',
                  border: '1px solid var(--line)',
                }}
              >
                <div style={{ fontWeight: 600, color: 'var(--green-dark)', marginBottom: '2px' }}>
                  AI Extraction ({extractedData.readability})
                </div>
                <div>Instrument: {extractedData.instrumentType}</div>
                <div>Reading: {extractedData.visibleReading !== null ? `${extractedData.visibleReading} ${extractedData.visibleUnit}` : 'Obscured'}</div>
                {extractedData.instrumentSettings && <div>Settings: {extractedData.instrumentSettings}</div>}
              </div>
            )}
          </div>
        )}

        {/* Verification & Comparison Panel */}
        <div className="btns" style={{ marginTop: '8px', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            className="btn ghost"
            style={{ fontSize: '11px', padding: '2px 6px' }}
            onClick={() => setShowComparison(!showComparison)}
          >
            <CheckCircle2 size={12} />
            <span>{showComparison ? 'Hide comparison' : 'Compare with reading'}</span>
          </button>

          <button
            type="button"
            className="iconbtn"
            title={`Download ${item.name}`}
            aria-label={`Download ${item.name}`}
            onClick={() => {
              const a = document.createElement('a');
              a.download = item.name;
              if (item.dataUrl) {
                a.href = item.dataUrl;
              } else {
                const blob = new Blob([item.text || ''], { type: item.type || 'text/plain' });
                a.href = URL.createObjectURL(blob);
              }
              a.click();
            }}
          >
            <Download size={13} />
          </button>

          {onDelete && (
            <button className="iconbtn danger-text" onClick={onDelete} aria-label={`Delete ${item.name}`}>
              <Trash2 size={13} />
            </button>
          )}
        </div>

        {showComparison && (
          <div style={{ marginTop: '8px', padding: '8px', background: 'var(--paper)', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '6px' }}>
              <button
                type="button"
                className={`btn ${comparisonMode === 'extracted' ? 'primary' : 'ghost'}`}
                style={{ fontSize: '10px', padding: '2px 6px' }}
                onClick={() => { setComparisonMode('extracted'); setComparisonVerdict(null); }}
              >
                AI Extracted
              </button>
              <button
                type="button"
                className={`btn ${comparisonMode === 'manual' ? 'primary' : 'ghost'}`}
                style={{ fontSize: '10px', padding: '2px 6px' }}
                onClick={() => { setComparisonMode('manual'); setComparisonVerdict(null); }}
              >
                Manual comparison
              </button>
            </div>

            <label style={{ fontSize: '11px', display: 'block', marginBottom: '2px' }}>
              Recorded trial observation:
            </label>
            <div style={{ display: 'flex', gap: '4px', marginBottom: '6px' }}>
              <input
                type="number"
                step="any"
                value={recordedValue}
                onChange={(e) => { setRecordedValue(e.target.value); setComparisonVerdict(null); }}
                style={{ width: '65px', padding: '2px 4px', fontSize: '11px' }}
                placeholder="e.g. 2.00"
              />
              <select
                value={recordedUnit}
                onChange={(e) => { setRecordedUnit(e.target.value as MeasurementUnit); setComparisonVerdict(null); }}
                style={{ width: '55px', padding: '2px 4px', fontSize: '11px' }}
              >
                <option value="V">V</option>
                <option value="mV">mV</option>
                <option value="A">A</option>
                <option value="mA">mA</option>
                <option value="Ω">Ω</option>
              </select>
            </div>

            {comparisonMode === 'manual' && (
              <>
                <label style={{ fontSize: '11px', display: 'block', marginBottom: '2px' }}>
                  Reference / benchmark reading:
                </label>
                <div style={{ display: 'flex', gap: '4px', marginBottom: '6px' }}>
                  <input
                    type="number"
                    step="any"
                    value={manualBenchValue}
                    onChange={(e) => { setManualBenchValue(e.target.value); setComparisonVerdict(null); }}
                    style={{ width: '65px', padding: '2px 4px', fontSize: '11px' }}
                    placeholder="e.g. 2.02"
                  />
                  <select
                    value={manualBenchUnit}
                    onChange={(e) => { setManualBenchUnit(e.target.value as MeasurementUnit); setComparisonVerdict(null); }}
                    style={{ width: '55px', padding: '2px 4px', fontSize: '11px' }}
                  >
                    <option value="V">V</option>
                    <option value="mV">mV</option>
                    <option value="A">A</option>
                    <option value="mA">mA</option>
                    <option value="Ω">Ω</option>
                  </select>
                </div>
              </>
            )}

            <div style={{ display: 'flex', gap: '8px', marginBottom: '6px', fontSize: '10px' }}>
              <div>
                <label style={{ display: 'block' }}>Rel Tol (%):</label>
                <input
                  type="number"
                  step="any"
                  value={relTolerancePercent}
                  onChange={(e) => { setRelTolerancePercent(e.target.value); setComparisonVerdict(null); }}
                  style={{ width: '48px', padding: '1px 3px', fontSize: '10px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block' }}>Abs Tol:</label>
                <input
                  type="number"
                  step="any"
                  value={absToleranceBase}
                  onChange={(e) => { setAbsToleranceBase(e.target.value); setComparisonVerdict(null); }}
                  style={{ width: '48px', padding: '1px 3px', fontSize: '10px' }}
                />
              </div>
            </div>

            <div style={{ marginBottom: '6px' }}>
              <label style={{ fontSize: '10px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <input
                  type="checkbox"
                  checked={sameObservation}
                  onChange={(e) => { setSameObservation(e.target.checked); setComparisonVerdict(null); }}
                />
                Confirm photograph and observation refer to exact same event
              </label>
            </div>

            <button
              className="btn primary"
              style={{ fontSize: '10px', padding: '2px 8px', width: '100%' }}
              onClick={handleRunComparison}
            >
              Verify reading agreement
            </button>

            {comparisonVerdict && (
              <div
                style={{
                  marginTop: '6px',
                  padding: '4px 6px',
                  borderRadius: '3px',
                  fontSize: '10px',
                  background:
                    comparisonVerdict.status === 'consistent'
                      ? 'var(--selected)'
                      : comparisonVerdict.status === 'discrepancy'
                      ? 'var(--error-bg)'
                      : 'var(--warn-bg)',
                  color:
                    comparisonVerdict.status === 'consistent'
                      ? 'var(--green-dark)'
                      : comparisonVerdict.status === 'discrepancy'
                      ? 'var(--error)'
                      : 'var(--warn)',
                }}
              >
                <strong>{comparisonVerdict.status.toUpperCase()}:</strong> {comparisonVerdict.reason}
                {comparisonVerdict.absoluteDifference !== undefined && (
                  <div>Delta: {comparisonVerdict.absoluteDifference.toFixed(4)} (Allowed: {comparisonVerdict.allowedDifference?.toFixed(4)})</div>
                )}
                {effectiveRunId && comparisonVerdict.status !== 'consistent' && (
                  <button
                    type="button"
                    className="btn ghost"
                    style={{ fontSize: '9px', padding: '2px 4px', marginTop: '4px', width: '100%' }}
                    onClick={handlePersistFinding}
                  >
                    Persist discrepancy finding to run
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
