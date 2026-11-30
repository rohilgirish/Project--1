import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FileText } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { Tag } from '../components/feedback/Tag';
import { Dialog } from '../components/feedback/Dialog';
import { Discipline, ProtocolStep } from '../domain/models/types';
import { parseProtocolDraft } from '../features/intelligence/contracts';

export const ProtocolsPage: React.FC = () => {
  const { state, createProtocol, showToast } = useWorkspace();
  const navigate = useNavigate();
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [isDraftOpen, setIsDraftOpen] = useState(false);

  // Protocol creation form state
  const [title, setTitle] = useState('');
  const [discipline, setDiscipline] = useState<Discipline>('Physics');
  const [description, setDescription] = useState('');
  const [nominal, setNominal] = useState('220');
  const [requiredTrials, setRequiredTrials] = useState('3');
  const [parsedSteps, setParsedSteps] = useState<ProtocolStep[] | null>(null);

  // Draft extraction state
  const [sourceDoc, setSourceDoc] = useState('');
  const [draftJsonInput, setDraftJsonInput] = useState('');
  const [draftError, setDraftError] = useState<string | null>(null);

  const handleCreate = () => {
    if (!title.trim()) return alert('Please enter a protocol title.');
    const steps: ProtocolStep[] = parsedSteps && parsedSteps.length > 0 ? parsedSteps : [
      { id: 'S1', text: `Record the nominal resistor value (${nominal} Ω).`, kind: 'resistor' },
      { id: 'S2', text: 'Document instrument range and configuration.', kind: 'settings' },
      { id: 'S3', text: `Record ${requiredTrials} paired voltage/current observations.`, kind: 'trials' },
      { id: 'S4', text: 'Attach supporting experimental observations or evidence.', kind: 'evidence' },
    ];

    const proto = createProtocol({
      title: title.trim(),
      discipline,
      version: '1.0',
      description: description.trim() || 'Laboratory experimental protocol specification.',
      steps,
      requiredTrials: Number(requiredTrials) || 3,
      nominal: Number(nominal) || 220,
    });
    setIsNewOpen(false);
    setParsedSteps(null);
    navigate(`/protocols/${proto.id}`);
  };

  const handleLoadSampleDraft = () => {
    const sampleDoc = `PHYSICS 201: Verification of Ohm's Law in DC Circuits
Students must measure the characteristic resistance of a 220 ohm test resistor.
Step 1: Record the color-code nominal resistance of 220 ohm.
Step 2: Note the DC power supply voltage limit and multimeter scale range.
Step 3: Collect exactly 3 paired voltage and current readings across the resistor.
Step 4: Attach bench instrument photographs as experimental evidence.`;

    const sampleJson = JSON.stringify(
      {
        title: "Verification of Ohm's Law in DC Circuits",
        description: "Standard undergraduate teaching-lab Ohm's law measurement protocol.",
        steps: [
          { text: "Record nominal resistor color-code resistance", kind: "resistor", sourceQuote: "nominal resistance of 220 ohm" },
          { text: "Note power supply voltage limit and multimeter scale", kind: "settings", sourceQuote: "multimeter scale range" },
          { text: "Collect paired voltage and current readings", kind: "trials", sourceQuote: "Collect exactly 3 paired voltage and current readings" },
          { text: "Attach instrument photographs as evidence", kind: "evidence", sourceQuote: "Attach bench instrument photographs" },
        ],
        requiredTrials: { value: 3, sourceQuote: "Collect exactly 3 paired voltage and current readings" },
        nominalResistanceOhm: { value: 220, sourceQuote: "220 ohm test resistor" },
        tolerancePercent: null,
        unresolved: [],
      },
      null,
      2
    );

    setSourceDoc(sampleDoc);
    setDraftJsonInput(sampleJson);
    setDraftError(null);
  };

  const handleVerifyAndApplyDraft = () => {
    setDraftError(null);
    if (!sourceDoc.trim()) {
      setDraftError('Please provide original source document text.');
      return;
    }
    if (!draftJsonInput.trim()) {
      setDraftError('Please provide model-generated JSON draft.');
      return;
    }

    const res = parseProtocolDraft(draftJsonInput, sourceDoc);
    if (!res.ok) {
      setDraftError(res.error);
      return;
    }

    const draft = res.value;
    setTitle(draft.title);
    setDescription(draft.description);
    if (draft.nominalResistanceOhm) {
      setNominal(String(draft.nominalResistanceOhm.value));
    }
    if (draft.requiredTrials) {
      setRequiredTrials(String(draft.requiredTrials.value));
    }

    const steps: ProtocolStep[] = draft.steps.map((s, idx) => ({
      id: `S${idx + 1}`,
      text: s.text,
      kind: s.kind,
    }));
    setParsedSteps(steps);

    setIsDraftOpen(false);
    setIsNewOpen(true);
    showToast('Verified draft applied with verbatim quotations. Review before saving.');
  };

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="eyebrow">LABORATORY METHODS</div>
          <h1>Protocols</h1>
          <p>Review the reference method and requirements before starting a run.</p>
        </div>

        <div className="btns">
          <button className="btn ghost" onClick={() => setIsDraftOpen(true)}>
            <FileText size={14} />
            <span>Draft from text</span>
          </button>
          <button className="btn primary" onClick={() => { setParsedSteps(null); setIsNewOpen(true); }}>
            <Plus size={14} />
            <span>New protocol</span>
          </button>
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Protocol library</h2>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Protocol</th>
                <th>Discipline</th>
                <th>Version</th>
                <th>Required trials</th>
                <th style={{ width: '100px' }}></th>
              </tr>
            </thead>
            <tbody>
              {state.protocols.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="table-name">{p.title}</div>
                    <div className="mono small muted">{p.id}</div>
                  </td>
                  <td>
                    <Tag variant="blue">{p.discipline}</Tag>
                  </td>
                  <td>
                    <Tag variant="default">v{p.version}</Tag>
                  </td>
                  <td className="mono">{p.requiredTrials}</td>
                  <td>
                    <button
                      className="btn ghost"
                      style={{ fontSize: '11px', padding: '3px 8px' }}
                      onClick={() => navigate(`/protocols/${p.id}`)}
                    >
                      View / edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="small muted" style={{ marginTop: '14px' }}>
          Protocol changes create a new version. New experiments use the latest version; existing runs preserve a snapshot when created.
        </p>
      </div>

      <Dialog
        isOpen={isNewOpen}
        title="New protocol"
        onClose={() => setIsNewOpen(false)}
        footer={
          <>
            <button className="btn ghost" onClick={() => setIsNewOpen(false)}>
              Cancel
            </button>
            <button className="btn primary" onClick={handleCreate}>
              Save protocol
            </button>
          </>
        }
      >
        <div className="field">
          <label htmlFor="proto-title">Protocol title</label>
          <input
            id="proto-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Verification of Ohm’s law"
          />
        </div>

        <div className="grid2">
          <div className="field">
            <label htmlFor="proto-disc">Discipline</label>
            <select
              id="proto-disc"
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value as Discipline)}
            >
              <option value="Physics">Physics</option>
              <option value="Electronics">Electronics</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Materials Science">Materials Science</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="proto-trials">Required paired readings</label>
            <input
              id="proto-trials"
              type="number"
              value={requiredTrials}
              onChange={(e) => setRequiredTrials(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="proto-nominal">Nominal resistance (Ω)</label>
          <input
            id="proto-nominal"
            type="number"
            value={nominal}
            onChange={(e) => setNominal(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="proto-desc">Description</label>
          <textarea
            id="proto-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Purpose, safety guidelines, and scope..."
            rows={3}
          />
        </div>
      </Dialog>

      <Dialog
        isOpen={isDraftOpen}
        title="Draft Protocol from Document"
        onClose={() => setIsDraftOpen(false)}
        footer={
          <>
            <button className="btn ghost" onClick={handleLoadSampleDraft}>
              Load sample syllabus
            </button>
            <button className="btn ghost" onClick={() => setIsDraftOpen(false)}>
              Cancel
            </button>
            <button className="btn primary" onClick={handleVerifyAndApplyDraft}>
              Verify quotes & use draft
            </button>
          </>
        }
      >
        <p className="small muted" style={{ marginBottom: '12px' }}>
          Draft only. Quotes must appear verbatim in the source document. No AI output can approve or activate a protocol without human review.
        </p>

        {draftError && (
          <div className="callout" style={{ background: 'var(--error-bg)', borderColor: 'var(--error)', marginBottom: '12px' }}>
            <p className="small" style={{ color: 'var(--error)', fontWeight: 500 }}>
              Draft validation error: {draftError}
            </p>
          </div>
        )}

        <div className="field">
          <label htmlFor="draft-source">Original laboratory source text</label>
          <textarea
            id="draft-source"
            value={sourceDoc}
            onChange={(e) => setSourceDoc(e.target.value)}
            placeholder="Paste syllabus, protocol handbook, or laboratory instructions..."
            rows={4}
          />
        </div>

        <div className="field">
          <label htmlFor="draft-json">Model-extracted protocol JSON draft</label>
          <textarea
            id="draft-json"
            value={draftJsonInput}
            onChange={(e) => setDraftJsonInput(e.target.value)}
            placeholder='Paste JSON draft (with title, steps, sourceQuote fields)...'
            rows={6}
            style={{ fontFamily: 'monospace', fontSize: '11px' }}
          />
        </div>
      </Dialog>
    </div>
  );
};
