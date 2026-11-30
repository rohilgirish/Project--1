import React, { useState, useMemo } from 'react';
import { useSavedRevision } from '../features/reports/useSavedRevision';
import { useWorkspace } from '../state/WorkspaceContext';
import { calculateCompleteness } from '../domain/validation/deterministicRules';
import { calculateMeanResistance } from '../domain/calculations/scientificMath';
import { buildPassport, comparePassports, Passport } from '../features/reports/passport';
import { assessOhmTrial } from '../features/intelligence/verification';
import { ReviewStatus } from '../features/review/reviewEngine';

export const CompareRunsPage: React.FC = () => {
  const { state, isHydrating, saveStatus } = useWorkspace();
  const nonLegacy = state.runs.filter((r) => !r.id.startsWith('LT-00'));
  const defaultA = nonLegacy[0]?.id || state.runs[0]?.id || '';
  const defaultB = nonLegacy[1]?.id || state.runs[1]?.id || defaultA;
  const [runAId, setRunAId] = useState(defaultA);
  const [runBId, setRunBId] = useState(defaultB);

  const runA = state.runs.find((r) => r.id === runAId);
  const runB = state.runs.find((r) => r.id === runBId);

  const canRead = !isHydrating && (saveStatus === 'idle' || saveStatus === 'saved');
  const revA = useSavedRevision(runA, canRead);
  const revB = useSavedRevision(runB, canRead);
  const compA = runA ? calculateCompleteness(runA.checks) : null;
  const compB = runB ? calculateCompleteness(runB.checks) : null;

  const meanA = runA ? calculateMeanResistance(runA.measurements) : null;
  const meanB = runB ? calculateMeanResistance(runB.measurements) : null;

  const makePassport = (run: typeof runA, revision: typeof revA): Passport | null => {
    if (!run || !revision) return null;
    try {
      const proto = run.protocolSnapshot || state.protocols.find((p) => p.id === run.protocolId);
      const nominal = proto?.nominal ?? null;
      const tolerance = proto?.tolerancePercent ?? null;
      const trials = run.measurements.map((m) => {
        const check = assessOhmTrial(m.v, m.i, nominal, tolerance);
        const resistanceOhm = 'resistanceOhm' in check ? check.resistanceOhm : null;
        return {
          resistanceOhm,
          consistency: check.status,
        };
      });

      const realEvidenceIds = run.evidence.map((e) => e.id);

      return buildPassport({
        runId: run.id,
        runRevisionId: revision.id,
        protocolVersionId: `PV-${run.protocolId}-v${run.protocolVersion}`,
        createdAt: revision.createdAt,
        checks: run.checks.map((c) => ({ id: c.id, satisfied: c.ok })),
        trials,
        findings: run.findings.map((f) => ({
          id: f.id,
          status: (f.status || 'Open') as ReviewStatus,
          evidenceIds: f.evidenceIds || [],
        })),
        evidenceIds: realEvidenceIds,
      });
    } catch {
      return null;
    }
  };

  const passportA = useMemo(() => makePassport(runA, revA), [runA, revA, state.protocols]);
  const passportB = useMemo(() => makePassport(runB, revB), [runB, revB, state.protocols]);

  const comparison = useMemo(() => {
    if (!passportA || !passportB) return null;
    try {
      return comparePassports(passportA, passportB);
    } catch {
      return null;
    }
  }, [passportA, passportB]);

  const resistanceDelta =
    meanA?.mean !== null && meanB?.mean !== null && meanA && meanB
      ? (meanA.mean - meanB.mean).toFixed(2)
      : '—';

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="eyebrow">RESEARCH ANALYSIS</div>
          <h1>Compare runs</h1>
          <p>Compare documentation, not the empirical validity of experimental conclusions.</p>
        </div>
      </div>

      <div className="section">
        {comparison && (
          <div
            className="callout"
            style={{
              marginBottom: '20px',
              background: comparison.meanDeltaOhm !== null ? 'var(--selected)' : 'var(--warn-bg)',
              borderColor: comparison.meanDeltaOhm !== null ? 'var(--green)' : 'var(--warn)',
            }}
          >
            {comparison.meanDeltaOhm !== null ? (
              <p style={{ color: 'var(--green-dark)', fontWeight: 500 }}>
                Passport Comparison: Both runs execute protocol v{runA?.protocolVersion}. Mean resistance delta: {comparison.meanDeltaOhm.toFixed(2)} Ω ({comparison.percentDeltaFromRight?.toFixed(2)}% difference).
              </p>
            ) : (
              <p style={{ color: 'var(--warn)', fontWeight: 500 }}>
                Passport Warning: Runs use different protocol versions or lack valid positive resistance readings. Direct scientific comparison requires identical reference baselines.
              </p>
            )}
          </div>
        )}

        <div className="grid2" style={{ marginBottom: '20px' }}>
          <div className="field">
            <label htmlFor="select-run-a">Reference run (Run A)</label>
            <select
              id="select-run-a"
              value={runAId}
              onChange={(e) => setRunAId(e.target.value)}
            >
              {state.runs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} · {r.title}{r.id.startsWith('LT-00') ? ' (Legacy Demo)' : ''}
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
            >
              {state.runs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} · {r.title}{r.id.startsWith('LT-00') ? ' (Legacy Demo)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '220px' }}>Metric</th>
                <th>{runA ? `${runA.id} (${runA.title})` : 'Run A'}</th>
                <th>{runB ? `${runB.id} (${runB.title})` : 'Run B'}</th>
                <th style={{ width: '120px' }}>Comparative Delta</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Protocol Version</strong></td>
                <td className="mono">{runA ? `v${runA.protocolVersion}` : '—'}</td>
                <td className="mono">{runB ? `v${runB.protocolVersion}` : '—'}</td>
                <td className="mono">{runA?.protocolVersion === runB?.protocolVersion ? 'Identical' : 'Mismatch'}</td>
              </tr>
              <tr>
                <td><strong>Nominal Resistor (Ω)</strong></td>
                <td className="mono">{runA?.resistor || '—'}</td>
                <td className="mono">{runB?.resistor || '—'}</td>
                <td className="mono">
                  {runA && runB ? `${Number(runA.resistor) - Number(runB.resistor)} Ω` : '—'}
                </td>
              </tr>
              <tr>
                <td><strong>Recorded Paired Trials</strong></td>
                <td className="mono">{meanA?.validPairsCount || 0}</td>
                <td className="mono">{meanB?.validPairsCount || 0}</td>
                <td className="mono">
                  {meanA && meanB ? meanA.validPairsCount - meanB.validPairsCount : '—'}
                </td>
              </tr>
              <tr>
                <td><strong>Mean Calculated R (Ω)</strong></td>
                <td className="mono">{meanA?.mean !== null && meanA ? meanA.mean.toFixed(2) : '—'}</td>
                <td className="mono">{meanB?.mean !== null && meanB ? meanB.mean.toFixed(2) : '—'}</td>
                <td className="mono">{resistanceDelta !== '—' ? `${resistanceDelta} Ω` : '—'}</td>
              </tr>
              <tr>
                <td><strong>Documentation Completeness</strong></td>
                <td className="mono">{compA ? `${compA.done}/${compA.total} (${compA.percent}%)` : '—'}</td>
                <td className="mono">{compB ? `${compB.done}/${compB.total} (${compB.percent}%)` : '—'}</td>
                <td className="mono">{compA && compB ? `${compA.percent - compB.percent}%` : '—'}</td>
              </tr>
              <tr>
                <td><strong>Evidence Records</strong></td>
                <td className="mono">{runA?.evidence.length || 0}</td>
                <td className="mono">{runB?.evidence.length || 0}</td>
                <td className="mono">{runA && runB ? runA.evidence.length - runB.evidence.length : '—'}</td>
              </tr>
              <tr>
                <td><strong>Unresolved Review Items</strong></td>
                <td className="mono">{compA?.unresolvedCount || 0}</td>
                <td className="mono">{compB?.unresolvedCount || 0}</td>
                <td className="mono">{compA && compB ? compA.unresolvedCount - compB.unresolvedCount : '—'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
