import React, { useState } from 'react';
import { RefreshCw, Download, RotateCcw, AlertTriangle } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { checkPromptApiAvailability } from '../services/ai/aiGateway';
import { Tag } from '../components/feedback/Tag';
import { PromptApiAvailability } from '../domain/models/types';

export const SettingsPage: React.FC = () => {
  const {
    state,
    firebase,
    setCloudPrivacyConsent,
    exportWorkspaceJson,
    resetWorkspace,
    showToast,
  } = useWorkspace();

  const [modelState, setModelState] = useState<{
    availability: PromptApiAvailability;
    checked: boolean;
    notes: string;
  }>({
    availability: 'unavailable',
    checked: false,
    notes: 'Detected; availability not checked',
  });
  const [checking, setChecking] = useState(false);

  const handleCheckModel = async () => {
    setChecking(true);
    const result = await checkPromptApiAvailability();
    setModelState({
      availability: result.availability,
      checked: true,
      notes: result.availability,
    });
    setChecking(false);
    showToast(`Browser Prompt API status: ${result.availability}`);
  };

  const handleExport = async () => {
    const jsonStr = await exportWorkspaceJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `labtrace-workspace-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported workspace JSON');
  };

  const handleReset = async () => {
    if (confirm('Are you sure you want to reset all records to the approved demonstration dataset?')) {
      await resetWorkspace();
    }
  };

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="eyebrow">WORKSPACE ADMINISTRATION</div>
          <h1>Settings</h1>
          <p>Manage local records, privacy, inference gateways and integration readiness.</p>
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Inference configuration</h2>
        </div>

        <h3>Firebase AI Logic</h3>
        <p className="small" style={{ marginBottom: '8px' }}>
          Status:{' '}
          <Tag variant={firebase.status === 'INITIALIZED' ? 'ok' : 'warn'}>
            {firebase.status === 'INITIALIZED' ? 'Configured & Authenticated' : 'Not configured (Client Standby)'}
          </Tag>
        </p>
        <p className="small muted" style={{ lineHeight: 1.5, marginBottom: '16px' }}>
          Deterministic rule-based checks execute in local TypeScript. Firebase AI Logic routes complex narrative synthesis to Google AI backend with App Check attestation.
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <span className="small">
            <strong>Browser model API:</strong>{' '}
            <span className="mono">{modelState.notes}</span>
          </span>

          <button className="btn ghost" onClick={handleCheckModel} disabled={checking} style={{ fontSize: '12px' }}>
            <RefreshCw size={12} className={checking ? 'spin' : ''} />
            <span>Check browser model availability</span>
          </button>
        </div>

        <h3 style={{ marginTop: '16px' }}>Cloud privacy policy</h3>
        <label className="checklabel">
          <input
            type="checkbox"
            checked={state.cloudPrivacyConsent}
            onChange={(e) => setCloudPrivacyConsent(e.target.checked)}
          />
          <span>Allow approved, sanitized context to be used in future cloud analysis.</span>
        </label>
        <p className="small muted" style={{ marginTop: '4px' }}>
          This setting does not transmit any data. Private original bench data must never automatically fall back to cloud.
        </p>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Verification log</h2>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '140px' }}>Date</th>
                <th style={{ width: '90px' }}>Experiment</th>
                <th>Execution Mode</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {state.logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="muted" style={{ textAlign: 'center', padding: '16px' }}>
                    No verification records yet. Run verification on an experiment to record audit events.
                  </td>
                </tr>
              ) : (
                state.logs.map((l) => (
                  <tr key={l.id}>
                    <td className="small muted">
                      {new Date(l.date).toLocaleDateString()} {new Date(l.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="mono">{l.run}</td>
                    <td>{l.mode}</td>
                    <td>{l.result}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Local workspace storage</h2>
        </div>

        <div className="callout warn" style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <AlertTriangle size={15} />
            <strong>Storage Encryption & Privacy Notice:</strong>
          </div>
          <p className="small">
            Browser storage (localStorage and IndexedDB) is not encrypted and may be cleared by the browser.
            Do not enter real confidential research data in this prototype environment.
          </p>
        </div>

        <div className="btns">
          <button className="btn ghost" onClick={handleExport}>
            <Download size={14} />
            <span>Export workspace JSON</span>
          </button>

          <button className="btn danger" onClick={handleReset}>
            <RotateCcw size={14} />
            <span>Reset sample records</span>
          </button>
        </div>
      </div>
    </div>
  );
};
