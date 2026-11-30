import React, { useState, useMemo } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { calculateCompleteness } from '../domain/validation/deterministicRules';
import { calculateMeanResistance } from '../domain/calculations/scientificMath';
import { labCases, evaluateCase, type LabCase } from '../features/labCatalog/cases';
import { MathFormula } from '../components/scientific/MathFormula';
import { Tag } from '../components/feedback/Tag';

export const CompareRunsPage: React.FC = () => {
  const { state } = useWorkspace();
  const defaultA = state.runs[0]?.id || '';
  const defaultB = state.runs[1]?.id || defaultA;
  const [runAId, setRunAId] = useState(defaultA);
  const [runBId, setRunBId] = useState(defaultB);

  const runA = state.runs.find((r) => r.id === runAId);
  const runB = state.runs.find((r) => r.id === runBId);

  const protoA = runA?.protocolSnapshot || state.protocols.find((p) => p.id === runA?.protocolId);
  const protoB = runB?.protocolSnapshot || state.protocols.find((p) => p.id === runB?.protocolId);

  const caseA: LabCase | undefined = useMemo(() => {
    const cid = runA?.templateId || protoA?.templateId;
    return cid ? labCases.find((c) => c.id === cid) : undefined;
  }, [runA, protoA]);

  const caseB: LabCase | undefined = useMemo(() => {
    const cid = runB?.templateId || protoB?.templateId;
    return cid ? labCases.find((c) => c.id === cid) : undefined;
  }, [runB, protoB]);

  const compA = runA ? calculateCompleteness(runA.checks) : null;
  const compB = runB ? calculateCompleteness(runB.checks) : null;

  // Determine physical units and quantity compatibility
  const unitA = runA?.unit || caseA?.unit || (runA?.measurements?.length ? 'Ω' : '');
  const unitB = runB?.unit || caseB?.unit || (runB?.measurements?.length ? 'Ω' : '');
  const disciplineA = runA?.discipline || protoA?.discipline || 'Physics';
  const disciplineB = runB?.discipline || protoB?.discipline || 'Physics';

  const isCompatibleQuantity = Boolean(
    (unitA && unitB && unitA === unitB) ||
      (caseA && caseB && caseA.id === caseB.id) ||
      (protoA && protoB && protoA.id === protoB.id)
  );

  // Mean & evaluation calculations for Run A
  const evalDataA = useMemo(() => {
    if (!runA) return null;
    if (caseA && runA.trials && runA.trials.length > 0) {
      const evals = runA.trials.map((t) => evaluateCase(caseA, t));
      const validVals = evals.map((e) => e.value).filter((v): v is number => v !== null && Number.isFinite(v));
      const mean = validVals.length > 0 ? validVals.reduce((sum, v) => sum + v, 0) / validVals.length : null;
      return {
        evals,
        mean,
        unit: caseA.unit,
        target: caseA.target,
        formula: caseA.formula,
        validCount: validVals.length,
      };
    }
    if (runA.measurements && runA.measurements.length > 0) {
      const meanRes = calculateMeanResistance(runA.measurements);
      return {
        evals: [],
        mean: meanRes.mean,
        unit: 'Ω',
        target: protoA?.nominal ?? 220,
        formula: 'R = V / I',
        validCount: meanRes.validPairsCount,
      };
    }
    return null;
  }, [runA, caseA, protoA]);

  // Mean & evaluation calculations for Run B
  const evalDataB = useMemo(() => {
    if (!runB) return null;
    if (caseB && runB.trials && runB.trials.length > 0) {
      const evals = runB.trials.map((t) => evaluateCase(caseB, t));
      const validVals = evals.map((e) => e.value).filter((v): v is number => v !== null && Number.isFinite(v));
      const mean = validVals.length > 0 ? validVals.reduce((sum, v) => sum + v, 0) / validVals.length : null;
      return {
        evals,
        mean,
        unit: caseB.unit,
        target: caseB.target,
        formula: caseB.formula,
        validCount: validVals.length,
      };
    }
    if (runB.measurements && runB.measurements.length > 0) {
      const meanRes = calculateMeanResistance(runB.measurements);
      return {
        evals: [],
        mean: meanRes.mean,
        unit: 'Ω',
        target: protoB?.nominal ?? 220,
        formula: 'R = V / I',
        validCount: meanRes.validPairsCount,
      };
    }
    return null;
  }, [runB, caseB, protoB]);

  // Comparative delta
  const comparativeDelta = useMemo(() => {
    if (!isCompatibleQuantity || evalDataA?.mean === null || evalDataB?.mean === null || evalDataA?.mean === undefined || evalDataB?.mean === undefined) {
      return null;
    }
    const delta = evalDataA.mean - evalDataB.mean;
    const pct = evalDataB.mean !== 0 ? Math.abs((delta / evalDataB.mean) * 100) : null;
    return {
      delta,
      pct,
      unit: evalDataA.unit,
    };
  }, [isCompatibleQuantity, evalDataA, evalDataB]);

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="eyebrow">RESEARCH ANALYSIS & REPRODUCIBILITY</div>
          <h1>Compare runs</h1>
          <p>
            Cross-experiment comparative analysis with rigorous physical quantity compatibility gating and documentation audit.
          </p>
        </div>
      </div>

      <div className="section">
        {/* Quantity Compatibility Notice */}
        {!isCompatibleQuantity ? (
          <div className="callout warn" style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <AlertTriangle size={18} style={{ color: 'var(--warn)', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Physical Quantity Incompatibility:</strong> Direct numerical comparison between{' '}
                <strong>{runA?.id}</strong> ({unitA || disciplineA}) and <strong>{runB?.id}</strong> ({unitB || disciplineB}) is
                scientifically invalid. Cross-quantity arithmetic comparison is prohibited. Comparative analysis is restricted to
                documentation completeness, audit trail integrity, and metadata only.
              </div>
            </div>
          </div>
        ) : comparativeDelta ? (
          <div
            className="callout"
            style={{
              marginBottom: '20px',
              background: 'var(--selected)',
              borderColor: 'var(--green)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <CheckCircle2 size={18} style={{ color: 'var(--green-dark)', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Compatible Physical Baseline:</strong> Both runs evaluate <strong>{evalDataA?.unit}</strong>.
                Mean comparative delta (A − B): <strong>{comparativeDelta.delta > 0 ? '+' : ''}{comparativeDelta.delta.toFixed(4)} {comparativeDelta.unit}</strong>{' '}
                {comparativeDelta.pct !== null && `(${comparativeDelta.pct.toFixed(2)}% difference)`}.
              </div>
            </div>
          </div>
        ) : null}

        {/* Run Selector Controls */}
        <div className="grid2" style={{ marginBottom: '20px' }}>
          <div className="field">
            <label htmlFor="select-run-a">Reference run (Run A)</label>
            <select
              id="select-run-a"
              value={runAId}
              onChange={(e) => setRunAId(e.target.value)}
              style={{ fontSize: '13px' }}
            >
              {state.runs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} · {r.title} ({r.discipline || 'Physics'})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="select-run-b">Comparison run (Run B)</label>
            <select
              id="select-run-b"
              value={runBId}
              onChange={(e) => setRunBId(e.target.value)}
              style={{ fontSize: '13px' }}
            >
              {state.runs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} · {r.title} ({r.discipline || 'Physics'})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Comparative Metrics Table */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '220px' }}>Metric</th>
                <th>{runA ? `${runA.id} (${runA.title})` : 'Run A'}</th>
                <th>{runB ? `${runB.id} (${runB.title})` : 'Run B'}</th>
                <th style={{ width: '150px' }}>Comparative Delta</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Discipline</strong></td>
                <td><Tag variant="default">{disciplineA}</Tag></td>
                <td><Tag variant="default">{disciplineB}</Tag></td>
                <td className="mono">{disciplineA === disciplineB ? 'Matched' : 'Cross-discipline'}</td>
              </tr>
              <tr>
                <td><strong>Protocol Version</strong></td>
                <td className="mono">{runA ? `v${runA.protocolVersion}` : '—'}</td>
                <td className="mono">{runB ? `v${runB.protocolVersion}` : '—'}</td>
                <td className="mono">{runA?.protocolVersion === runB?.protocolVersion ? 'Identical' : 'Mismatch'}</td>
              </tr>
              <tr>
                <td><strong>Governing Formula</strong></td>
                <td>{evalDataA?.formula ? <MathFormula formula={evalDataA.formula} /> : '—'}</td>
                <td>{evalDataB?.formula ? <MathFormula formula={evalDataB.formula} /> : '—'}</td>
                <td className="mono">{evalDataA?.formula === evalDataB?.formula ? 'Identical' : 'Different'}</td>
              </tr>
              <tr>
                <td><strong>Target Reference</strong></td>
                <td className="mono">{evalDataA?.target !== undefined ? `${evalDataA.target} ${evalDataA.unit}` : '—'}</td>
                <td className="mono">{evalDataB?.target !== undefined ? `${evalDataB.target} ${evalDataB.unit}` : '—'}</td>
                <td className="mono">
                  {isCompatibleQuantity && evalDataA?.target !== undefined && evalDataB?.target !== undefined
                    ? `${(evalDataA.target - evalDataB.target).toFixed(2)} ${evalDataA.unit}`
                    : 'Incompatible'}
                </td>
              </tr>
              <tr>
                <td><strong>Valid Observations / Trials</strong></td>
                <td className="mono">{evalDataA?.validCount ?? runA?.measurements.length ?? 0}</td>
                <td className="mono">{evalDataB?.validCount ?? runB?.measurements.length ?? 0}</td>
                <td className="mono">
                  {(evalDataA?.validCount ?? runA?.measurements.length ?? 0) -
                    (evalDataB?.validCount ?? runB?.measurements.length ?? 0)}
                </td>
              </tr>
              <tr>
                <td><strong>Mean Calculated Result</strong></td>
                <td className="mono">
                  {evalDataA?.mean !== null && evalDataA?.mean !== undefined
                    ? `${evalDataA.mean.toFixed(4)} ${evalDataA.unit}`
                    : '—'}
                </td>
                <td className="mono">
                  {evalDataB?.mean !== null && evalDataB?.mean !== undefined
                    ? `${evalDataB.mean.toFixed(4)} ${evalDataB.unit}`
                    : '—'}
                </td>
                <td className="mono" style={{ fontWeight: 600 }}>
                  {isCompatibleQuantity && comparativeDelta
                    ? `${comparativeDelta.delta > 0 ? '+' : ''}${comparativeDelta.delta.toFixed(4)} ${comparativeDelta.unit}`
                    : 'Prohibited'}
                </td>
              </tr>
              <tr>
                <td><strong>Documentation Completeness</strong></td>
                <td className="mono">{compA ? `${compA.done}/${compA.total} (${compA.percent}%)` : '—'}</td>
                <td className="mono">{compB ? `${compB.done}/${compB.total} (${compB.percent}%)` : '—'}</td>
                <td className="mono">{compA && compB ? `${compA.percent - compB.percent}%` : '—'}</td>
              </tr>
              <tr>
                <td><strong>Supporting Evidence Records</strong></td>
                <td className="mono">{runA?.evidence.length || 0}</td>
                <td className="mono">{runB?.evidence.length || 0}</td>
                <td className="mono">{runA && runB ? runA.evidence.length - runB.evidence.length : '—'}</td>
              </tr>
              <tr>
                <td><strong>Unresolved Findings</strong></td>
                <td className="mono">{compA?.unresolvedCount || 0}</td>
                <td className="mono">{compB?.unresolvedCount || 0}</td>
                <td className="mono">{compA && compB ? compA.unresolvedCount - compB.unresolvedCount : '—'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Side-by-Side Completeness Bars */}
        <div style={{ marginTop: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div style={{ background: 'var(--paper)', padding: '16px', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontWeight: 600 }}>{runA?.id} Completeness</span>
              <span className="mono">{compA?.percent}%</span>
            </div>
            <div style={{ background: 'var(--line)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
              <div
                style={{
                  background: 'var(--green)',
                  height: '100%',
                  width: `${compA?.percent || 0}%`,
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>

          <div style={{ background: 'var(--paper)', padding: '16px', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontWeight: 600 }}>{runB?.id} Completeness</span>
              <span className="mono">{compB?.percent}%</span>
            </div>
            <div style={{ background: 'var(--line)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
              <div
                style={{
                  background: 'var(--green)',
                  height: '100%',
                  width: `${compB?.percent || 0}%`,
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
