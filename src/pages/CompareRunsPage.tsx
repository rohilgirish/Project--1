import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { compareScientificRuns } from '../domain/calculations/scientificComparison';
import { MathFormula } from '../components/scientific/MathFormula';
import { Tag } from '../components/feedback/Tag';
import { SearchableSelect } from '../components/feedback/SearchableSelect';
import { labCases } from '../features/labCatalog/cases';

export const CompareRunsPage: React.FC = () => {
  const { state, loadMultidisciplinaryDemoRuns } = useWorkspace();
  const initialA = state.runs[0]?.id || '';
  const initialB = state.runs.find((r) => r.id !== initialA)?.id || '';
  const [templateAId, setTemplateAId] = useState('');
  const [templateBId, setTemplateBId] = useState('');
  const [runAId, setRunAId] = useState(initialA);
  const [runBId, setRunBId] = useState(initialB);
  const [onlyCompatibleB, setOnlyCompatibleB] = useState(false);

  const templateOptions = useMemo(() => {
    const sorted = [...labCases].sort((a, b) => a.title.localeCompare(b.title));
    return [
      { value: '', label: `All Templates (${sorted.length})`, sublabel: 'Show saved runs across all templates' },
      ...sorted.map((c) => {
        const count = state.runs.filter((r) => r.templateId === c.id).length;
        return {
          value: c.id,
          label: `${c.id} · ${c.title}`,
          sublabel: `${c.discipline} · ${count} saved ${count === 1 ? 'run' : 'runs'}`,
          keywords: `${c.id} ${c.title} ${c.discipline}`,
        };
      }),
    ];
  }, [state.runs]);

  const validRunsA = useMemo(() => {
    return state.runs.filter((r) => !templateAId || r.templateId === templateAId);
  }, [state.runs, templateAId]);

  useEffect(() => {
    if (validRunsA.length === 0) {
      if (runAId !== '') setRunAId('');
      return;
    }
    if (!validRunsA.some((r) => r.id === runAId)) {
      setRunAId(validRunsA[0].id);
    }
  }, [validRunsA, runAId]);

  const runA = validRunsA.find((r) => r.id === runAId);
  const protoA = runA?.protocolSnapshot || state.protocols.find((p) => p.id === runA?.protocolId);

  const validRunsB = useMemo(() => {
    return state.runs.filter((r) => {
      if (templateBId && r.templateId !== templateBId) return false;
      if (runA && r.id === runA.id) return false;
      if (onlyCompatibleB) {
        if (!runA) return false;
        const pB = r.protocolSnapshot || state.protocols.find((pr) => pr.id === r.protocolId);
        return compareScientificRuns(runA, r, protoA, pB).isCompatibleQuantity;
      }
      return true;
    });
  }, [state.runs, state.protocols, templateBId, onlyCompatibleB, runA, protoA]);

  useEffect(() => {
    if (validRunsB.length === 0) {
      if (runBId !== '') setRunBId('');
      return;
    }
    if (!validRunsB.some((r) => r.id === runBId)) {
      setRunBId(validRunsB[0].id);
    }
  }, [validRunsB, runBId]);

  const runB = validRunsB.find((r) => r.id === runBId);
  const protoB = runB?.protocolSnapshot || state.protocols.find((p) => p.id === runB?.protocolId);

  const runAOptions = useMemo(
    () =>
      validRunsA.map((r) => {
        const p = r.protocolSnapshot || state.protocols.find((pr) => pr.id === r.protocolId);
        const disc = r.discipline || p?.discipline || 'Physics';
        return {
          value: r.id,
          label: `${r.id} · ${r.title}`,
          sublabel: `${disc} · v${r.protocolVersion}${r.templateId ? ` · ${r.templateId}` : ''}`,
          keywords: `${r.id} ${r.title} ${disc} ${r.templateId || ''}`,
        };
      }),
    [validRunsA, state.protocols]
  );

  const runBOptions = useMemo(
    () =>
      validRunsB.map((r) => {
        const p = r.protocolSnapshot || state.protocols.find((pr) => pr.id === r.protocolId);
        const disc = r.discipline || p?.discipline || 'Physics';
        return {
          value: r.id,
          label: `${r.id} · ${r.title}`,
          sublabel: `${disc} · v${r.protocolVersion}${r.templateId ? ` · ${r.templateId}` : ''}`,
          keywords: `${r.id} ${r.title} ${disc} ${r.templateId || ''}`,
        };
      }),
    [validRunsB, state.protocols]
  );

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

        {/* Template & Run Selector Controls */}
        <div className="grid2" style={{ marginBottom: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="select-template-a">Template Filter A (100)</label>
              <SearchableSelect
                id="select-template-a"
                ariaLabel="Filter Run A by Template"
                options={templateOptions}
                value={templateAId}
                onChange={setTemplateAId}
                placeholder="All Templates (100)"
                searchPlaceholder="Search LAB-001..LAB-100..."
              />
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="select-run-a">Reference run (Run A)</label>
              <SearchableSelect
                id="select-run-a"
                ariaLabel="Reference run (Run A)"
                options={runAOptions}
                value={runA?.id || ''}
                onChange={setRunAId}
                placeholder={runAOptions.length === 0 ? 'No saved runs for template' : 'Select Reference Run A...'}
                searchPlaceholder="Search by run ID, name, or discipline..."
                emptyText="No saved runs match Template A."
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="select-template-b">Template Filter B (100)</label>
              <SearchableSelect
                id="select-template-b"
                ariaLabel="Filter Run B by Template"
                options={templateOptions}
                value={templateBId}
                onChange={setTemplateBId}
                placeholder="All Templates (100)"
                searchPlaceholder="Search LAB-001..LAB-100..."
              />
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="select-run-b">Comparison run (Run B)</label>
              <SearchableSelect
                id="select-run-b"
                ariaLabel="Comparison run (Run B)"
                options={runBOptions}
                value={runB?.id || ''}
                onChange={setRunBId}
                placeholder={runBOptions.length === 0 ? 'No compatible runs found' : 'Select Comparison Run B...'}
                searchPlaceholder="Search by run ID, name, or discipline..."
                emptyText="No compatible runs available for Run A."
              />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={onlyCompatibleB}
              onChange={(e) => setOnlyCompatibleB(e.target.checked)}
            />
            <span>Filter Run B to scientifically compatible runs only</span>
          </label>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Link
              to={runA?.templateId ? `/experiments/${runA.templateId}` : templateBId ? `/experiments/${templateBId}` : templateAId ? `/experiments/${templateAId}` : '/experiments'}
              className="btn ghost"
              style={{ textDecoration: 'none', fontSize: '12.5px' }}
            >
              <Plus size={13} />
              <span>{runA?.templateId ? `Create Compatible Run (${runA.templateId})` : 'Create Run from 100 Templates'}</span>
            </Link>
            <button
              className="btn ghost"
              style={{ fontSize: '12.5px' }}
              onClick={() => {
                const added = loadMultidisciplinaryDemoRuns();
                if (added.length >= 2) {
                  setTemplateAId('');
                  setTemplateBId('');
                  setRunAId(added[0].id);
                  setRunBId(added[1].id);
                }
              }}
            >
              <span>Load Synthetic Demo Workspace</span>
            </button>
          </div>
        </div>

        {!runA || !runB ? (
          <div className="section" style={{ textAlign: 'center', padding: '36px 24px', marginBottom: '20px' }}>
            <h3 style={{ marginBottom: '8px' }}>
              {!runA
                ? 'No Reference Run Selected'
                : onlyCompatibleB
                ? `No scientifically compatible runs available for ${runA.id}`
                : 'Select a second saved run to compare'}
            </h3>
            <p className="muted" style={{ maxWidth: '560px', margin: '0 auto 18px', fontSize: '14px' }}>
              {onlyCompatibleB && runA
                ? `No other saved run shares ${runA.id}'s physical quantity, unit, calculation model, and protocol version. Create a second independent run for ${runA.templateId || 'this experiment'} or disable compatible-only filtering to audit documentation metadata.`
                : 'Scientific comparison requires two distinct saved runs. Create a new run from any of the 100 templates or load the synthetic demo workspace.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <Link
                to={runA?.templateId ? `/experiments/${runA.templateId}` : templateBId ? `/experiments/${templateBId}` : templateAId ? `/experiments/${templateAId}` : '/experiments'}
                className="btn primary"
                style={{ textDecoration: 'none' }}
              >
                <Plus size={14} />
                <span>{runA?.templateId ? `Create Compatible Run (${runA.templateId})` : 'Create Compatible Run'}</span>
              </Link>
              <button
                className="btn ghost"
                onClick={() => {
                  const added = loadMultidisciplinaryDemoRuns();
                  if (added.length >= 2) {
                    setTemplateAId('');
                    setTemplateBId('');
                    setRunAId(added[0].id);
                    setRunBId(added[1].id);
                  }
                }}
              >
                <span>Load Synthetic Demo Workspace</span>
              </button>
            </div>
          </div>
        ) : (
        <>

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
        </>
        )}
      </div>
    </div>
  );
};
