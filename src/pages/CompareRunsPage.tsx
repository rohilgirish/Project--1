import React, { useState, useMemo } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { compareScientificRuns } from '../domain/calculations/scientificComparison';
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

  const comparison = useMemo(() => {
    if (!runA || !runB) return null;
    return compareScientificRuns(runA, runB, protoA, protoB);
  }, [runA, runB, protoA, protoB]);

  const disciplineA = runA?.discipline || protoA?.discipline || 'Physics';
  const disciplineB = runB?.discipline || protoB?.discipline || 'Physics';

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
        {comparison && !comparison.isCompatibleQuantity ? (
          <div className="callout warn" style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <AlertTriangle size={18} style={{ color: 'var(--warn)', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Physical Quantity Incompatibility:</strong>{' '}
                {comparison.incompatibilityReason} Comparative analysis is restricted to documentation completeness, audit trail integrity, and metadata only.
              </div>
            </div>
          </div>
        ) : comparison && comparison.comparativeDelta !== null ? (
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
                <strong>Compatible Physical Baseline:</strong> Both runs evaluate <strong>{comparison.unitA}</strong> ({comparison.quantityA}).
                Mean comparative delta (A − B): <strong>{comparison.comparativeDelta > 0 ? '+' : ''}{comparison.comparativeDelta.toFixed(4)} {comparison.unitA}</strong>{' '}
                {comparison.relativePercentDelta !== null && `(${comparison.relativePercentDelta.toFixed(2)}% difference)`}.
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
                <td className="mono">{comparison ? `v${comparison.protocolVersionA}` : '—'}</td>
                <td className="mono">{comparison ? `v${comparison.protocolVersionB}` : '—'}</td>
                <td className="mono">{comparison?.sameProtocolVersion ? 'Identical' : 'Mismatch'}</td>
              </tr>
              <tr>
                <td><strong>Governing Formula</strong></td>
                <td>{comparison?.formulaA ? <MathFormula formula={comparison.formulaA} /> : '—'}</td>
                <td>{comparison?.formulaB ? <MathFormula formula={comparison.formulaB} /> : '—'}</td>
                <td className="mono">{comparison?.sameCalculationModel ? 'Identical' : 'Different'}</td>
              </tr>
              <tr>
                <td><strong>Target Reference</strong></td>
                <td className="mono">{comparison?.targetA !== null && comparison?.targetA !== undefined ? `${comparison.targetA} ${comparison.unitA}` : '—'}</td>
                <td className="mono">{comparison?.targetB !== null && comparison?.targetB !== undefined ? `${comparison.targetB} ${comparison.unitB}` : '—'}</td>
                <td className="mono">
                  {comparison?.isCompatibleQuantity && comparison.targetA !== null && comparison.targetB !== null
                    ? `${(comparison.targetA - comparison.targetB).toFixed(2)} ${comparison.unitA}`
                    : 'Incompatible'}
                </td>
              </tr>
              <tr>
                <td><strong>Valid Observations / Trials</strong></td>
                <td className="mono">{comparison?.validCountA ?? 0}</td>
                <td className="mono">{comparison?.validCountB ?? 0}</td>
                <td className="mono">
                  {(comparison?.validCountA ?? 0) - (comparison?.validCountB ?? 0)}
                </td>
              </tr>
              <tr>
                <td><strong>Mean Calculated Result</strong></td>
                <td className="mono">
                  {comparison?.meanA !== null && comparison?.meanA !== undefined
                    ? `${comparison.meanA.toFixed(4)} ${comparison.unitA}`
                    : '—'}
                </td>
                <td className="mono">
                  {comparison?.meanB !== null && comparison?.meanB !== undefined
                    ? `${comparison.meanB.toFixed(4)} ${comparison.unitB}`
                    : '—'}
                </td>
                <td className="mono" style={{ fontWeight: 600 }}>
                  {comparison?.isCompatibleQuantity && comparison.comparativeDelta !== null
                    ? `${comparison.comparativeDelta > 0 ? '+' : ''}${comparison.comparativeDelta.toFixed(4)} ${comparison.unitA}`
                    : 'Prohibited'}
                </td>
              </tr>
              <tr>
                <td><strong>Documentation Completeness</strong></td>
                <td className="mono">{comparison ? `${comparison.completenessA.satisfied}/${comparison.completenessA.total} (${comparison.completenessA.percent}%)` : '—'}</td>
                <td className="mono">{comparison ? `${comparison.completenessB.satisfied}/${comparison.completenessB.total} (${comparison.completenessB.percent}%)` : '—'}</td>
                <td className="mono">{comparison?.documentationDeltaPoints !== null && comparison?.documentationDeltaPoints !== undefined ? `${comparison.documentationDeltaPoints}%` : '—'}</td>
              </tr>
              <tr>
                <td><strong>Supporting Evidence Records</strong></td>
                <td className="mono">{runA?.evidence.length || 0}</td>
                <td className="mono">{runB?.evidence.length || 0}</td>
                <td className="mono">{runA && runB ? runA.evidence.length - runB.evidence.length : '—'}</td>
              </tr>
              <tr>
                <td><strong>Unresolved Findings</strong></td>
                <td className="mono">{runA?.findings.filter((f) => f.status === 'Open' || f.status === 'Confirmed').length || 0}</td>
                <td className="mono">{runB?.findings.filter((f) => f.status === 'Open' || f.status === 'Confirmed').length || 0}</td>
                <td className="mono">
                  {(runA?.findings.filter((f) => f.status === 'Open' || f.status === 'Confirmed').length || 0) -
                    (runB?.findings.filter((f) => f.status === 'Open' || f.status === 'Confirmed').length || 0)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Side-by-Side Completeness Bars */}
        <div style={{ marginTop: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div style={{ background: 'var(--paper)', padding: '16px', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontWeight: 600 }}>{runA?.id} Completeness</span>
              <span className="mono">{comparison?.completenessA.percent}%</span>
            </div>
            <div style={{ background: 'var(--line)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
              <div
                style={{
                  background: 'var(--green)',
                  height: '100%',
                  width: `${comparison?.completenessA.percent || 0}%`,
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>

          <div style={{ background: 'var(--paper)', padding: '16px', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontWeight: 600 }}>{runB?.id} Completeness</span>
              <span className="mono">{comparison?.completenessB.percent}%</span>
            </div>
            <div style={{ background: 'var(--line)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
              <div
                style={{
                  background: 'var(--green)',
                  height: '100%',
                  width: `${comparison?.completenessB.percent || 0}%`,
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
