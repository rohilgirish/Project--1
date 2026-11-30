import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck, Terminal } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';

export const LandingPage: React.FC = () => {
  const { firebase } = useWorkspace();

  return (
    <div style={{ maxWidth: '880px', margin: '40px auto 0' }}>
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <div className="eyebrow" style={{ color: 'var(--green)', marginBottom: '8px' }}>
          LABTRACE AI — SCIENTIFIC EXPERIMENT VERIFICATION & RESEARCH INTEGRITY WORKSPACE
        </div>
        <h1 style={{ fontFamily: 'var(--serif)', fontSize: '38px', fontWeight: 400, lineHeight: 1.15, marginBottom: '16px' }}>
          From experimental evidence to traceable scientific insights.
        </h1>
        <p style={{ fontSize: '16px', color: 'var(--muted)', maxWidth: '680px', margin: '0 auto 24px', lineHeight: 1.6 }}>
          LabTrace AI is an offline-first experimental documentation and verification platform for university laboratories
          and research environments, combining deterministic mathematical validation across 9 scientific disciplines with privacy-preserving on-device AI.
        </p>

        <div className="btns" style={{ justifyContent: 'center' }}>
          <Link to="/overview" className="btn primary" style={{ padding: '9px 20px', fontSize: '14px' }}>
            <span>Enter research workspace</span>
            <ArrowRight size={16} />
          </Link>
          <Link to="/experiments" className="btn ghost" style={{ padding: '9px 18px', fontSize: '14px' }}>
            <span>Browse 100 experiment cases</span>
          </Link>
        </div>
      </div>

      <div className="grid2" style={{ marginBottom: '32px' }}>
        <div className="section">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <CheckCircle2 size={18} style={{ color: 'var(--green)' }} />
            <h3 style={{ margin: 0 }}>Deterministic Scientific Engine</h3>
          </div>
          <p className="small muted">
            100% reproducible mathematical verification across optical, chemical, thermal, biomedical, metrological,
            and electrical disciplines without arithmetic hallucination.
          </p>
        </div>

        <div className="section">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <ShieldCheck size={18} style={{ color: 'var(--blue)' }} />
            <h3 style={{ margin: 0 }}>Privacy-Preserving Hybrid Architecture</h3>
          </div>
          <p className="small muted">
            Sensitive bench photographs and observational notes remain strictly on-device in ONLY_ON_DEVICE mode.
            Zero network leakage; cloud inference is reserved for sanitized, consent-bound synthesis.
          </p>
        </div>
      </div>

      <div className="section" style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}>
        <div className="section-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Terminal size={16} />
            <h3 style={{ margin: 0 }}>System Readiness Status</h3>
          </div>
          <Link to="/setup" className="btn ghost" style={{ fontSize: '12px', padding: '4px 10px' }}>
            Diagnostics
          </Link>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
            <span className="muted">Firebase Web Client:</span>
            <span>
              <span className="status-dot" />
              {firebase.status === 'INITIALIZED' ? 'Initialized (labtrace-ai-6bd20)' : 'Config Standby'}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
            <span className="muted">Chrome Prompt API (Gemini Nano):</span>
            <span>
              <span className="status-dot dot-warn" />
              Unavailable (Active Release Blocker · Flags/Download Required)
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
            <span className="muted">Multidisciplinary Experiment Library:</span>
            <span>
              100 Synthetic Cases across 9 Disciplines · 300 Trial Records
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
