import React, { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { calculateCompleteness } from '../domain/validation/deterministicRules';

export const ReportsPage: React.FC = () => {
  const { state } = useWorkspace();
  const defaultRunId = state.runs[0]?.id || '';
  const [selectedRunId, setSelectedRunId] = useState(defaultRunId);
  const activeRunId = selectedRunId || defaultRunId;

  const run = state.runs.find((r) => r.id === activeRunId);
  const protocol = run ? run.protocolSnapshot || state.protocols.find((p) => p.id === run.protocolId) : undefined;
  const comp = run ? calculateCompleteness(run.checks) : null;
  const gaps = run ? run.checks.filter((c) => !c.ok) : [];

  const handleExportJson = () => {
    if (!run) return;
    const passport = {
      specVersion: '2.0',
      type: 'LabTrace_Reproducibility_Passport',
      exportedAt: new Date().toISOString(),
      disclaimer:
        'This report describes recorded documentation completeness. It does not certify that the experiment was performed correctly or is reproducible.',
      run,
      protocol,
      completeness: comp,
    };

    const blob = new Blob([JSON.stringify(passport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `passport-${run.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div>
      <div className="page-head no-print">
        <div className="page-head-titles">
          <div className="eyebrow">RESEARCH RECORDS</div>
          <h1>Reproducibility passports</h1>
          <p>Generate a transparent, exportable record of experimental documentation.</p>
        </div>

        <div className="btns">
          <div style={{ display: 'inline-flex', alignItems: 'center', marginRight: '8px' }}>
            <select
              value={selectedRunId}
              onChange={(e) => setSelectedRunId(e.target.value)}
              style={{ width: 'auto', padding: '6px 10px', fontSize: '13px' }}
            >
              {state.runs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} · {r.title}
                </option>
              ))}
            </select>
          </div>

          <button className="btn ghost" onClick={handleExportJson}>
            <Download size={14} />
            <span>Export JSON</span>
          </button>

          <button className="btn primary" onClick={handlePrint}>
            <Printer size={14} />
            <span>Print / save PDF</span>
          </button>
        </div>
      </div>

      {run && (
        <div className="report">
          <div className="eyebrow" style={{ color: 'var(--green)', marginBottom: '4px' }}>
            LABTRACE / EXPERIMENTAL RECORD
          </div>
          <h1>{run.title}</h1>
          <div className="report-meta">
            {run.id} · Protocol v{run.protocolVersion} ·{' '}
            {new Date(run.created).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })}
          </div>

          <div className="callout warn" style={{ marginBottom: '24px' }}>
            <strong>Scientific Integrity Disclaimer:</strong> This report describes recorded documentation ({comp?.done}/{comp?.total} checks satisfied).
            It does not certify that the experiment was performed correctly or is reproducible.
          </div>

          <div className="stats" style={{ marginBottom: '24px' }}>
            <div className="stat">
              <div className="n">{comp ? `${comp.percent}%` : '—'}</div>
              <div className="label">Documentation Coverage</div>
            </div>
            <div className="stat">
              <div className="n">{run.measurements.filter((m) => m.v && m.i).length}</div>
              <div className="label">Paired Readings</div>
            </div>
            <div className="stat">
              <div className="n">{run.evidence.length}</div>
              <div className="label">Evidence Items</div>
            </div>
            <div className="stat">
              <div className="n">{gaps.length}</div>
              <div className="label">Unresolved Gaps</div>
            </div>
          </div>

          <h2>Protocol requirements</h2>
          <div className="table-wrap" style={{ margin: '8px 0 20px' }}>
            <table>
              <thead>
                <tr>
                  <th style={{ width: '60px' }}>Step</th>
                  <th>Requirement</th>
                  <th style={{ width: '100px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {protocol?.steps.map((s) => {
                  const check = run.checks.find((c) => c.step === s.id);
                  return (
                    <tr key={s.id}>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {s.id}
                      </td>
                      <td>{s.text}</td>
                      <td>
                        <span className={`status-dot ${check?.ok ? '' : 'dot-warn'}`} />
                        <span className="small">{check?.ok ? 'Satisfied' : 'Pending'}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h2>Measurements & Calculated Resistance</h2>
          <div className="table-wrap" style={{ margin: '8px 0 20px' }}>
            <table>
              <thead>
                <tr>
                  <th style={{ width: '60px' }}>Trial</th>
                  <th>Voltage (V)</th>
                  <th>Current (mA)</th>
                  <th>Calculated R (Ω)</th>
                </tr>
              </thead>
              <tbody>
                {run.measurements.map((m, idx) => {
                  const v = Number(m.v);
                  const i = Number(m.i);
                  const r = Number.isFinite(v) && Number.isFinite(i) && i !== 0 ? (1000 * v / i).toFixed(2) : '—';
                  return (
                    <tr key={m.id}>
                      <td className="mono">{idx + 1}</td>
                      <td className="mono">{m.v || '—'}</td>
                      <td className="mono">{m.i || '—'}</td>
                      <td className="mono" style={{ fontWeight: 600 }}>{r}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h2>Evidence references</h2>
          {run.evidence.length === 0 ? (
            <p className="small muted">No supporting evidence attached.</p>
          ) : (
            <ul className="small" style={{ margin: '8px 0 20px 20px', lineHeight: 1.6 }}>
              {run.evidence.map((e) => (
                <li key={e.id}>
                  <strong>{e.id} ({e.step}):</strong> {e.name} — <em>{e.type}</em>
                </li>
              ))}
            </ul>
          )}

          <h2>Current documentation gaps</h2>
          {gaps.length === 0 ? (
            <p className="small muted">None. All protocol checks satisfied.</p>
          ) : (
            <ul className="small" style={{ margin: '8px 0 20px 20px', lineHeight: 1.6 }}>
              {gaps.map((g) => (
                <li key={g.id}>
                  <strong>{g.step} — {g.title}:</strong> {g.detail}
                </li>
              ))}
            </ul>
          )}

          <h2>Observation notes</h2>
          <p className="small" style={{ lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
            {run.notes || 'No bench observation notes recorded.'}
          </p>

          <h2 style={{ marginTop: '24px' }}>Review & Verification history</h2>
          {run.reviews.length === 0 ? (
            <p className="small muted">No manual review events recorded.</p>
          ) : (
            <ul className="small" style={{ margin: '8px 0 0 20px', lineHeight: 1.6 }}>
              {run.reviews.map((r) => (
                <li key={r.id}>
                  {new Date(r.date).toLocaleDateString()}: Status changed to <strong>{r.newStatus}</strong> — {r.reviewerNote}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
