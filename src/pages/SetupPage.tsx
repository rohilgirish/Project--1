import React, { useEffect, useState } from 'react';
import { RefreshCw, AlertTriangle, CheckCircle } from 'lucide-react';
import { checkPromptApiAvailability } from '../services/ai/aiGateway';
import { useWorkspace } from '../state/WorkspaceContext';
import { PromptApiAvailability } from '../domain/models/types';
import { Tag } from '../components/feedback/Tag';

export const SetupPage: React.FC = () => {
  const { firebase } = useWorkspace();
  const [modelStatus, setModelStatus] = useState<{
    availability: PromptApiAvailability;
    detected: boolean;
    notes: string;
  }>({
    availability: 'unavailable',
    detected: false,
    notes: 'Checking...',
  });
  const [checking, setChecking] = useState(false);

  const runCheck = async () => {
    setChecking(true);
    const result = await checkPromptApiAvailability();
    setModelStatus(result);
    setChecking(false);
  };

  useEffect(() => {
    runCheck();
  }, []);

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="eyebrow">ENVIRONMENT DIAGNOSTICS</div>
          <h1>System Readiness & Setup</h1>
          <p>Inspect local Chrome Prompt API capabilities, Firebase AI Logic status and hardware limits.</p>
        </div>

        <div className="btns">
          <button className="btn ghost" onClick={runCheck} disabled={checking}>
            <RefreshCw size={14} className={checking ? 'spin' : ''} />
            <span>Re-run diagnostic</span>
          </button>
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>1. Chrome Prompt API (Gemini Nano)</h2>
          <Tag variant={modelStatus.availability === 'available' ? 'ok' : 'warn'}>
            {modelStatus.availability}
          </Tag>
        </div>

        <p className="small muted" style={{ marginBottom: '14px' }}>
          Prompt API Specification: <code>LanguageModel.availability()</code> returns one of four authoritative states:
          <code>"available"</code>, <code>"downloadable"</code>, <code>"downloading"</code>, or <code>"unavailable"</code>.
        </p>

        <div className="table-wrap" style={{ marginBottom: '14px' }}>
          <table>
            <tbody>
              <tr>
                <td style={{ width: '220px', fontWeight: 600 }}>API Global Detected:</td>
                <td>{modelStatus.detected ? 'Yes (window.LanguageModel defined)' : 'No (Requires Chrome 139+)'}</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>Current Availability State:</td>
                <td>
                  <span className={`status-dot ${modelStatus.availability === 'available' ? '' : 'dot-warn'}`} />
                  <strong>{modelStatus.availability}</strong>
                </td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>Diagnostic Details:</td>
                <td>{modelStatus.notes}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="callout warn">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <AlertTriangle size={15} />
            <strong>Hardware & Flag Requirements:</strong>
          </div>
          <p className="small">
            Hardware eligibility is not guaranteed by total RAM or shared GPU memory alone.
            To enable on-device Gemini Nano in Google Chrome, visit:
          </p>
          <ul className="small" style={{ margin: '6px 0 0 18px', lineHeight: 1.6 }}>
            <li><code>chrome://flags/#prompt-api-for-gemini-nano</code> → Enabled</li>
            <li><code>chrome://flags/#optimization-guide-on-device-model</code> → Enabled (BypassPerfRequirement)</li>
            <li>Relaunch Chrome and verify <strong>Optimization Guide On Device Model</strong> under <code>chrome://components</code>.</li>
          </ul>
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>2. Firebase AI Logic Cloud Gateway</h2>
          <Tag variant={firebase.status === 'INITIALIZED' ? 'ok' : 'warn'}>
            {firebase.status}
          </Tag>
        </div>

        <p className="small muted" style={{ marginBottom: '14px' }}>
          Cloud execution gateway with App Check Fraud Defense attestation.
        </p>

        <div className="table-wrap">
          <table>
            <tbody>
              <tr>
                <td style={{ width: '220px', fontWeight: 600 }}>Project ID:</td>
                <td className="mono">{firebase.config.projectId || 'labtrace-ai-6bd20'}</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>Cloud Model:</td>
                <td className="mono">{firebase.config.cloudModel || 'gemini-3.5-flash-lite'}</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>App Check Status:</td>
                <td>
                  {firebase.appCheck ? (
                    <span style={{ color: 'var(--green)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <CheckCircle size={14} /> Active
                    </span>
                  ) : (
                    <span className="muted">Standby (Client-side token provider)</span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
