import React, { useState, useRef } from 'react';
import { RefreshCw, Download, Upload, RotateCcw, AlertTriangle, Database } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { checkPromptApiAvailability } from '../services/ai/aiGateway';
import { Tag } from '../components/feedback/Tag';
import { PromptApiAvailability } from '../domain/models/types';

export const SettingsPage: React.FC = () => {
  const {
    state,
    firebase,
    saveStatus,
    setCloudPrivacyConsent,
    exportWorkspaceJson,
    importWorkspaceJson,
    resetWorkspace,
    showToast,
  } = useWorkspace();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showResetModal, setShowResetModal] = useState(false);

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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importWorkspaceJson(text);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch {
      // Toast displayed by context
    }
  };

  const handleResetConfirm = async () => {
    setShowResetModal(false);
    await resetWorkspace();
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

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px', flexWrap: 'wrap' }}>
          <span className="small" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Database size={14} style={{ color: 'var(--green)' }} />
            <strong>Engine:</strong> IndexedDB (Dexie.js v4 • 11 versioned tables)
          </span>
          <span className="small">
            <strong>Schema:</strong>{' '}
            <Tag variant="ok">V2 (Multidisciplinary Catalog)</Tag>
          </span>
          <span className="small">
            <strong>Status:</strong>{' '}
            <Tag variant={saveStatus === 'error' ? 'error' : saveStatus === 'saving' ? 'warn' : 'ok'}>
              {saveStatus === 'error' ? 'Write error' : saveStatus === 'saving' ? 'Saving...' : 'Synced to disk'}
            </Tag>
          </span>
          <span className="small muted">
            ({state.protocols.length} protocols • {state.runs.length} runs • {state.runs.reduce((acc, r) => acc + (r.evidence?.length || 0), 0)} evidence records)
          </span>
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

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json,application/json"
            style={{ display: 'none' }}
          />

          <button className="btn ghost" onClick={() => fileInputRef.current?.click()}>
            <Upload size={14} />
            <span>Import workspace backup</span>
          </button>

          <button className="btn danger" onClick={() => setShowResetModal(true)}>
            <RotateCcw size={14} />
            <span>Reset sample records</span>
          </button>
        </div>
      </div>

      {showResetModal && (
        <div className="dialog-overlay" role="dialog" aria-modal="true">
          <div className="dialog" style={{ maxWidth: '420px' }}>
            <div className="dialog-header">
              <h3>Confirm Workspace Reset</h3>
            </div>
            <div className="dialog-body">
              <p className="small" style={{ lineHeight: 1.5 }}>
                Resetting the workspace will overwrite all current runs and records in IndexedDB with the pristine demonstration dataset.
              </p>
              <p className="small warn" style={{ marginTop: '8px' }}>
                This action cannot be undone. Consider exporting a workspace JSON backup first.
              </p>
            </div>
            <div className="dialog-footer">
              <button className="btn ghost" onClick={() => setShowResetModal(false)}>
                Cancel
              </button>
              <button className="btn danger" onClick={handleResetConfirm}>
                Yes, Reset Workspace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
