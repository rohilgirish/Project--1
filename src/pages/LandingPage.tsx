import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Cpu,
  Cloud,
  Database,
  ExternalLink,
  Layers,
  Lock,
  Scale,
  Sparkles,
  GitBranch,
} from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { MathFormula } from '../components/scientific/MathFormula';

export const LandingPage: React.FC = () => {
  const { firebase } = useWorkspace();

  const disciplines = [
    { name: 'Physics & Optical Sciences', count: 18, example: 'Michelson interferometer (λ = 2000Δx / N)' },
    { name: 'Electronics & Electrical Engineering', count: 8, example: "Ohm's law verification (R = V / I)" },
    { name: 'Chemistry & Analytical Sciences', count: 17, example: 'Beer-Lambert absorbance (A = ε · c · l)' },
    { name: 'Materials Science & Characterization', count: 7, example: "Bragg's diffraction law (λ = 2d sin θ)" },
    { name: 'Mechanical & Thermal Engineering', count: 10, example: 'Energy imbalance (ΔQ̇ = 4184(mhΔTh − mcΔTc))' },
    { name: 'Signal Processing & Control Systems', count: 10, example: 'Nyquist-Shannon sampling (fs ≥ 2fmax)' },
    { name: 'Environmental Engineering', count: 10, example: 'Dissolved oxygen saturation (DO / DOsat)' },
    { name: 'Biomedical Engineering & Instrumentation', count: 10, example: 'ECG heart-rate derivation (60000 / RR)' },
    { name: 'Metrology & Quality Assurance', count: 10, example: 'Combined uncertainty (uc = √(uA² + uB² + uC²))' },
  ];

  return (
    <div style={{ maxWidth: '1080px', margin: '24px auto 48px', padding: '0 16px' }}>
      {/* Hero Section */}
      <div style={{ textAlign: 'center', marginBottom: '48px', paddingTop: '16px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'var(--selected)',
            color: 'var(--green-dark)',
            border: '1px solid rgba(52, 91, 69, 0.2)',
            borderRadius: 'var(--radius-pill)',
            padding: '4px 14px',
            fontSize: '12px',
            fontWeight: 600,
            letterSpacing: '0.04em',
            marginBottom: '20px',
          }}
        >
          <Sparkles size={13} />
          <span>RESEARCH REPRODUCIBILITY & SCIENTIFIC INTEGRITY WORKSPACE</span>
        </div>

        <h1
          style={{
            fontFamily: 'var(--serif)',
            fontSize: 'clamp(32px, 4.5vw, 48px)',
            fontWeight: 400,
            lineHeight: 1.15,
            color: 'var(--ink)',
            marginBottom: '18px',
            letterSpacing: '-0.015em',
          }}
        >
          Every experiment tells a story. Make it traceable.
        </h1>

        <p
          style={{
            fontSize: '17px',
            color: 'var(--muted)',
            maxWidth: '720px',
            margin: '0 auto 28px',
            lineHeight: 1.6,
          }}
        >
          A local-first scientific workspace for experimental verification, evidence intelligence and
          responsible hybrid AI across 100 benchmark experiments in nine laboratory disciplines.
        </p>

        <div className="btns" style={{ justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <Link
            to="/overview"
            className="btn primary"
            style={{ padding: '10px 22px', fontSize: '14px', borderRadius: 'var(--radius)' }}
          >
            <span>Enter research workspace</span>
            <ArrowRight size={16} />
          </Link>

          <Link
            to="/experiments"
            className="btn ghost"
            style={{ padding: '10px 20px', fontSize: '14px', borderRadius: 'var(--radius)' }}
          >
            <Layers size={16} />
            <span>Explore 100 experiments</span>
          </Link>

          <a
            href="https://github.com/rohilgirish/Project--1"
            target="_blank"
            rel="noreferrer"
            className="btn ghost"
            style={{ padding: '10px 18px', fontSize: '14px', borderRadius: 'var(--radius)' }}
          >
            <GitBranch size={16} />
            <span>GitHub repository</span>
            <ExternalLink size={13} style={{ opacity: 0.6 }} />
          </a>
        </div>
      </div>

      {/* Realistic Product Interface Preview Card */}
      <div
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--line)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden',
          marginBottom: '48px',
        }}
      >
        <div
          style={{
            background: 'var(--paper)',
            borderBottom: '1px solid var(--line)',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#e06c75' }} />
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#e5c07b' }} />
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#98c379' }} />
            <span className="mono muted" style={{ marginLeft: '12px' }}>
              labtrace.app / workspace / LAB-045 · Heat exchanger energy imbalance
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="ai-mode-badge ai-mode-nano">
              <Lock size={11} />
              <span>ONLY_ON_DEVICE</span>
            </span>
            <span className="ai-mode-badge ai-mode-cloud">
              <Cloud size={11} />
              <span>CONSENT_GATED_CLOUD</span>
            </span>
          </div>
        </div>

        <div style={{ padding: '24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '24px' }}>
            <div>
              <div className="eyebrow" style={{ color: 'var(--green)', marginBottom: '4px' }}>
                MECHANICAL & THERMAL ENGINEERING · DETERMINISTIC TOLERANCE VERIFICATION
              </div>
              <h3 style={{ fontFamily: 'var(--serif)', fontSize: '20px', marginBottom: '8px' }}>
                Heat exchanger energy imbalance verification
              </h3>
              <p className="small muted" style={{ marginBottom: '14px', lineHeight: 1.5 }}>
                Energy balance calculation based on fluid mass flows and temperatures. Evaluated against synthetic
                reference assumptions with 100% deterministic arithmetic.
              </p>

              <div
                style={{
                  background: 'var(--paper)',
                  border: '1px solid var(--line)',
                  borderRadius: 'var(--radius)',
                  padding: '12px 16px',
                  marginBottom: '16px',
                }}
              >
                <div style={{ fontSize: '11px', color: 'var(--muted)', marginBottom: '4px' }}>GOVERNING EQUATION</div>
                <div style={{ fontSize: '16px' }}>
                  <MathFormula formula="ΔQ̇ = 4184(mhΔTh − mcΔTc)" displayMode />
                </div>
                <div style={{ display: 'flex', gap: '16px', fontSize: '12px', marginTop: '6px', color: 'var(--muted)' }}>
                  <span>Target reference: <strong>0 W</strong></span>
                  <span>Tolerance: <strong>±0.05 W</strong></span>
                  <span>Unit: <strong>W</strong></span>
                </div>
              </div>

              {/* Sample Observation Matrix Preview */}
              <div className="table-wrap" style={{ border: '1px solid var(--line)', borderRadius: 'var(--radius)' }}>
                <table style={{ fontSize: '12px' }}>
                  <thead>
                    <tr>
                      <th>Trial</th>
                      <th>Hot mass (kg/s)</th>
                      <th>Hot ΔT (K)</th>
                      <th>Cold mass (kg/s)</th>
                      <th>Cold ΔT (K)</th>
                      <th>Result</th>
                      <th>Verification</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="mono">1</td>
                      <td className="mono">0.10</td>
                      <td className="mono">10.0</td>
                      <td className="mono">0.20</td>
                      <td className="mono">5.0</td>
                      <td className="mono" style={{ fontWeight: 600 }}>0.00 W</td>
                      <td><span className="trial-status trial-within">Within reference</span></td>
                    </tr>
                    <tr>
                      <td className="mono">2</td>
                      <td className="mono">0.15</td>
                      <td className="mono">10.0</td>
                      <td className="mono">0.20</td>
                      <td className="mono">5.0</td>
                      <td className="mono" style={{ fontWeight: 600 }}>2092 W</td>
                      <td><span className="trial-status trial-outside">Discrepancy</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right side preview: Privacy & Architecture Guarantee */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div
                style={{
                  background: 'var(--paper)',
                  border: '1px solid var(--line)',
                  borderRadius: 'var(--radius)',
                  padding: '16px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: 'var(--green-dark)' }}>
                  <ShieldCheck size={18} />
                  <strong style={{ fontSize: '13px' }}>Deterministic Math Layer</strong>
                </div>
                <p className="small muted" style={{ margin: 0, lineHeight: 1.5 }}>
                  Floating-point arithmetic is verified deterministically in JavaScript before any AI sees it.
                  Zero hallucinated numbers, fake tolerances, or unverified statistical assumptions.
                </p>
              </div>

              <div
                style={{
                  background: 'var(--paper)',
                  border: '1px solid var(--line)',
                  borderRadius: 'var(--radius)',
                  padding: '16px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: 'var(--cloud-blue)' }}>
                  <Lock size={18} />
                  <strong style={{ fontSize: '13px' }}>Privacy-First Hybrid AI</strong>
                </div>
                <p className="small muted" style={{ margin: 0, lineHeight: 1.5 }}>
                  Bench notes and experimental photographs remain strictly in Chrome's on-device Prompt API.
                  Cloud synthesis transmits only user-approved, SHA-256 hashed count summaries.
                </p>
              </div>

              <div
                style={{
                  background: 'var(--selected)',
                  border: '1px solid rgba(52, 91, 69, 0.2)',
                  borderRadius: 'var(--radius)',
                  padding: '14px',
                  fontSize: '12px',
                  color: 'var(--green-dark)',
                }}
              >
                <strong>Scientific Integrity Disclaimer:</strong> LabTrace AI evaluates documentation consistency and
                mathematical adherence. It does not certify empirical validity or replace expert human peer review.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Core Architecture Pillars */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '20px', marginBottom: '48px' }}>
        <div className="section" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', color: 'var(--green)' }}>
            <Cpu size={20} />
            <h3 style={{ margin: 0, fontSize: '16px' }}>On-Device AI (Gemini Nano)</h3>
          </div>
          <p className="small muted" style={{ lineHeight: 1.6 }}>
            Executes via Chrome's experimental Prompt API in <code>ONLY_ON_DEVICE</code> mode.
            Private bench notes, laboratory logs, and camera observations never leave the researcher's local machine.
          </p>
        </div>

        <div className="section" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', color: 'var(--cloud-blue)' }}>
            <Cloud size={20} />
            <h3 style={{ margin: 0, fontSize: '16px' }}>Cloud AI (Gemini 3.5 Flash-Lite)</h3>
          </div>
          <p className="small muted" style={{ lineHeight: 1.6 }}>
            Powers high-level synthesis with Firebase App Check attestation and cryptographic single-use consent.
            Transmits only sanitized trial counts—never raw readings, photos, or student identities.
          </p>
        </div>

        <div className="section" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', color: 'var(--warn)' }}>
            <Scale size={20} />
            <h3 style={{ margin: 0, fontSize: '16px' }}>Reproducibility Passports</h3>
          </div>
          <p className="small muted" style={{ lineHeight: 1.6 }}>
            Generates immutable, versioned verification records and audit passports. Distinguishes satisfied protocol
            steps from documentation gaps without empirical overclaiming.
          </p>
        </div>
      </div>

      {/* Multidisciplinary Laboratory Catalogue Showcase */}
      <div className="section" style={{ padding: '24px', marginBottom: '48px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
          <div>
            <div className="eyebrow" style={{ color: 'var(--green)' }}>100 BENCHMARK EXPERIMENTS</div>
            <h2 style={{ fontFamily: 'var(--serif)', fontSize: '24px', margin: '4px 0 0' }}>
              Nine scientific disciplines, 300 synthetic trial records
            </h2>
          </div>
          <Link to="/experiments" className="btn ghost" style={{ fontSize: '13px' }}>
            <span>Browse complete library</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '12px' }}>
          {disciplines.map((d) => (
            <Link
              key={d.name}
              to={`/experiments?discipline=${encodeURIComponent(d.name)}`}
              style={{
                background: 'var(--paper)',
                border: '1px solid var(--line)',
                borderRadius: 'var(--radius)',
                padding: '12px 14px',
                textDecoration: 'none',
                color: 'var(--ink)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '8px',
                transition: 'all var(--transition-fast)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '13px', color: 'var(--ink)' }}>{d.name}</strong>
                <span className="discipline-count-pill">{d.count}</span>
              </div>
              <span className="small muted" style={{ fontFamily: 'var(--serif)', fontSize: '12px' }}>
                {d.example}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* System Readiness & Live Status */}
      <div className="section" style={{ background: 'var(--paper)', border: '1px solid var(--line)', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Database size={16} />
            <h3 style={{ margin: 0, fontSize: '14px' }}>Live Runtime & Gateway Status</h3>
          </div>
          <Link to="/setup" className="btn ghost" style={{ fontSize: '12px', padding: '4px 10px' }}>
            Full system diagnostics
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px', fontSize: '13px' }}>
          <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
            <div className="muted" style={{ fontSize: '11px', marginBottom: '4px' }}>FIREBASE APP CHECK GATEWAY</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
              <span className="status-dot" />
              <span>{firebase.status === 'INITIALIZED' ? 'Enforced (labtrace-ai-6bd20)' : 'Standby'}</span>
            </div>
          </div>

          <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
            <div className="muted" style={{ fontSize: '11px', marginBottom: '4px' }}>CLOUD INFERENCE MODEL</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
              <span className="status-dot" />
              <span>gemini-3.5-flash-lite (Active)</span>
            </div>
          </div>

          <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
            <div className="muted" style={{ fontSize: '11px', marginBottom: '4px' }}>CHROME PROMPT API (NANO)</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
              <span className="status-dot dot-warn" />
              <span>Local On-Device Standby</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
