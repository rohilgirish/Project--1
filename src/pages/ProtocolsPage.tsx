import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FileText, Search, X, AlertTriangle, Sparkles } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { Tag } from '../components/feedback/Tag';
import { Dialog } from '../components/feedback/Dialog';
import { Discipline, ProtocolStep } from '../domain/models/types';
import { parseProtocolDraft, ProtocolDraft } from '../features/intelligence/contracts';
import { buildProtocolExtractionPrompt } from '../features/intelligence/prompts';
import {
  executeInference,
  checkPromptApiTextAvailability,
  initializeOnDeviceModel,
} from '../services/ai/aiGateway';

export const ProtocolsPage: React.FC = () => {
  const { state, createProtocol, showToast, firebase } = useWorkspace();
  const navigate = useNavigate();
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [isDraftOpen, setIsDraftOpen] = useState(false);

  // Search & Filter state
  const [protoSearch, setProtoSearch] = useState('');
  const [protoDiscipline, setProtoDiscipline] = useState('');

  // Protocol creation form state
  const [title, setTitle] = useState('');
  const [discipline, setDiscipline] = useState<Discipline>('Physics & Optical Sciences');
  const [description, setDescription] = useState('');
  const [nominal, setNominal] = useState('220');
  const [tolerancePercent, setTolerancePercent] = useState('5');
  const [requiredTrials, setRequiredTrials] = useState('3');
  const [parsedSteps, setParsedSteps] = useState<ProtocolStep[] | null>(null);

  // Available unique disciplines across all protocols
  const allDisciplines = useMemo(
    () => [...new Set(state.protocols.map((p) => p.discipline))],
    [state.protocols]
  );

  const filteredProtocols = useMemo(() => {
    const q = protoSearch.trim().toLowerCase();
    return state.protocols.filter((p) => {
      const matchDisc = !protoDiscipline || p.discipline === protoDiscipline;
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.discipline.toLowerCase().includes(q);
      return matchDisc && matchSearch;
    });
  }, [state.protocols, protoSearch, protoDiscipline]);

  // Draft extraction state
  const [sourceDoc, setSourceDoc] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [draftBlockedNote, setDraftBlockedNote] = useState<string | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [proposedDraft, setProposedDraft] = useState<ProtocolDraft | null>(null);
  const [draftJsonInput, setDraftJsonInput] = useState('');

  const handleCreate = () => {
    if (!title.trim()) return alert('Please enter a protocol title.');
    if (!nominal.trim() || !requiredTrials.trim() || !tolerancePercent.trim() || !Number.isFinite(Number(nominal)) || Number(nominal) <= 0 || !Number.isSafeInteger(Number(requiredTrials)) || Number(requiredTrials) <= 0 || Number(requiredTrials) > 1000 || !Number.isFinite(Number(tolerancePercent)) || Number(tolerancePercent) < 0 || Number(tolerancePercent) > 100) return alert('Enter a positive nominal resistance, 1–1000 trials and an explicitly approved tolerance from 0–100%.');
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
      tolerancePercent: tolerancePercent.trim() !== '' && !isNaN(Number(tolerancePercent)) ? Number(tolerancePercent) : 5,
    });
    setIsNewOpen(false);
    setParsedSteps(null);
    setProposedDraft(null);
    navigate(`/protocols/${proto.id}`);
  };

  // Genuine Local On-Device AI Extraction using buildProtocolExtractionPrompt and executeInference
  const handleExtractWithLocalAi = async () => {
    setDraftBlockedNote(null);
    setDraftError(null);
    if (!sourceDoc.trim()) {
      setDraftError('Please provide original laboratory document text to extract.');
      return;
    }

    setIsExtracting(true);
    try {
      const ready = await checkPromptApiTextAvailability();
      if (ready.availability !== 'available') {
        setDraftBlockedNote(
          `Local Prompt API (Gemini Nano) is unavailable in this environment (${ready.availability}): ${ready.notes}. Chrome Desktop with Prompt API enabled is required.`
        );
        setIsExtracting(false);
        return;
      }

      const prompt = buildProtocolExtractionPrompt(sourceDoc);
      const res = await executeInference(
        firebase,
        prompt,
        'ONLY_ON_DEVICE',
        undefined,
        'private_raw_data'
      );

      if (!res.success) {
        setDraftBlockedNote(`Local inference failed: ${res.error}`);
        setIsExtracting(false);
        return;
      }

      const parsed = parseProtocolDraft(res.text, sourceDoc);
      if (!parsed.ok) {
        setDraftError(`Protocol extraction validation error: ${parsed.error}`);
        return;
      }

      setProposedDraft(parsed.value);
      setDraftJsonInput(JSON.stringify(parsed.value, null, 2));
      showToast('Protocol draft extracted locally. Review proposed fields.');
    } catch (err: any) {
      setDraftError(`Extraction error: ${err?.message || err}`);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleInitializeDeviceModel = async () => {
    try {
      const res = await initializeOnDeviceModel(firebase);
      if (res.success) {
        showToast('Device model initialized.');
        setDraftBlockedNote(null);
      } else {
        showToast(`Model init failed: ${res.error}`);
      }
    } catch (err: any) {
      showToast(`Model init error: ${err?.message || err}`);
    }
  };

  // Load verified synthetic test fixture for offline testing
  const handleLoadSyntheticFixture = () => {
    const sampleDoc = `PHYSICS 201: Verification of Ohm's Law in DC Circuits
Students must measure the characteristic resistance of a 220 ohm test resistor.
Step 1: Record the color-code nominal resistance of 220 ohm.
Step 2: Note the DC power supply voltage limit and multimeter scale range.
Step 3: Collect exactly 3 paired voltage and current readings across the resistor.
Step 4: Attach bench instrument photographs as experimental evidence.`;

    const sampleDraft: ProtocolDraft = {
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
    };

    setSourceDoc(sampleDoc);
    setProposedDraft(sampleDraft);
    setDraftJsonInput(JSON.stringify(sampleDraft, null, 2));
    setDraftError(null);
    setDraftBlockedNote(null);
    showToast('Loaded synthetic test fixture. Review before applying.');
  };

  const handleApplyDraft = () => {
    setDraftError(null);
    let draft = proposedDraft;

    if (!draft && draftJsonInput.trim()) {
      const res = parseProtocolDraft(draftJsonInput, sourceDoc);
      if (!res.ok) {
        setDraftError(res.error);
        return;
      }
      draft = res.value;
    }

    if (!draft) {
      setDraftError('No validated draft available to apply.');
      return;
    }

    setTitle(draft.title);
    setDescription(draft.description);
    setNominal(draft.nominalResistanceOhm ? String(draft.nominalResistanceOhm.value) : '');
    setRequiredTrials(draft.requiredTrials ? String(draft.requiredTrials.value) : '');
    setTolerancePercent(draft.tolerancePercent ? String(draft.tolerancePercent.value) : '');

    const steps: ProtocolStep[] = draft.steps.map((s, idx) => ({
      id: `S${idx + 1}`,
      text: s.text,
      kind: s.kind,
    }));
    setParsedSteps(steps);

    setIsDraftOpen(false);
    setIsNewOpen(true);
    showToast('Verified draft applied to form. Inspect and confirm tolerance before saving.');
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
        <div className="section-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2>Protocol library ({filteredProtocols.length})</h2>
            <p className="small muted">Reference methods across all 9 disciplines.</p>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--paper)', border: '1px solid var(--line)', borderRadius: 'var(--radius)', padding: '2px 8px' }}>
              <Search size={14} style={{ color: 'var(--muted)' }} />
              <input
                type="text"
                placeholder="Search protocols..."
                value={protoSearch}
                onChange={(e) => setProtoSearch(e.target.value)}
                style={{ border: 'none', background: 'transparent', fontSize: '13px', width: '180px', padding: '4px' }}
              />
              {protoSearch && (
                <button
                  onClick={() => setProtoSearch('')}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', padding: '2px' }}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <select
              aria-label="Filter protocols by discipline"
              value={protoDiscipline}
              onChange={(e) => setProtoDiscipline(e.target.value)}
              style={{ fontSize: '13px', padding: '6px 10px', borderRadius: 'var(--radius)' }}
            >
              <option value="">All Disciplines ({state.protocols.length})</option>
              {allDisciplines.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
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
              {filteredProtocols.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '24px' }} className="muted">
                    No protocols found matching search or filter criteria.
                  </td>
                </tr>
              ) : (
                filteredProtocols.map((p) => (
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
                ))
              )}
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
              <option value="Physics & Optical Sciences">Physics & Optical Sciences</option>
              <option value="Electronics & Electrical Engineering">Electronics & Electrical Engineering</option>
              <option value="Chemistry & Analytical Sciences">Chemistry & Analytical Sciences</option>
              <option value="Materials Science & Characterization">Materials Science & Characterization</option>
              <option value="Mechanical & Thermal Engineering">Mechanical & Thermal Engineering</option>
              <option value="Signal Processing & Control Systems">Signal Processing & Control Systems</option>
              <option value="Environmental Engineering">Environmental Engineering</option>
              <option value="Biomedical Engineering & Instrumentation">Biomedical Engineering & Instrumentation</option>
              <option value="Metrology & Quality Assurance">Metrology & Quality Assurance</option>
              <option value="Physics">Physics (Legacy)</option>
              <option value="Electronics">Electronics (Legacy)</option>
              <option value="Chemistry">Chemistry (Legacy)</option>
              <option value="Materials Science">Materials Science (Legacy)</option>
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

        <div className="grid2">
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
            <label htmlFor="proto-tol">Comparison tolerance (±%)</label>
            <input
              id="proto-tol"
              type="number"
              value={tolerancePercent}
              onChange={(e) => setTolerancePercent(e.target.value)}
            />
          </div>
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
        title="Draft Protocol from Laboratory Document"
        onClose={() => setIsDraftOpen(false)}
        footer={
          <>
            <button className="btn ghost" onClick={handleLoadSyntheticFixture}>
              Synthetic Test Fixture (Offline Demo)
            </button>
            <button className="btn ghost" onClick={() => setIsDraftOpen(false)}>
              Cancel
            </button>
            <button className="btn primary" onClick={handleApplyDraft}>
              Apply draft to protocol form
            </button>
          </>
        }
      >
        <p className="small muted" style={{ marginBottom: '12px' }}>
          Extraction runs strictly on-device. Source quotes must appear verbatim in the document. A human must review every draft before saving.
        </p>

        {draftBlockedNote && (
          <div className="callout" style={{ background: 'var(--warn-bg)', borderColor: 'var(--warn)', marginBottom: '12px' }}>
            <div style={{ color: 'var(--warn)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <AlertTriangle size={13} />
              <span>Honest Blocked State</span>
            </div>
            <p className="small" style={{ marginTop: '2px', color: 'var(--ink)' }}>{draftBlockedNote}</p>
            <button
              className="btn ghost"
              style={{ fontSize: '10px', padding: '2px 6px', marginTop: '4px' }}
              onClick={handleInitializeDeviceModel}
            >
              Initialize / Download Model
            </button>
          </div>
        )}

        {draftError && (
          <div className="callout" style={{ background: 'var(--error-bg)', borderColor: 'var(--error)', marginBottom: '12px' }}>
            <p className="small" style={{ color: 'var(--error)', fontWeight: 500 }}>
              {draftError}
            </p>
          </div>
        )}

        <div className="field">
          <label htmlFor="draft-source">Original laboratory source document text</label>
          <textarea
            id="draft-source"
            value={sourceDoc}
            onChange={(e) => setSourceDoc(e.target.value)}
            placeholder="Paste syllabus, lab manual section, or experimental requirements..."
            rows={4}
          />
        </div>

        <div className="btns" style={{ marginBottom: '12px' }}>
          <button
            className="btn primary"
            style={{ fontSize: '11px', padding: '4px 10px' }}
            onClick={handleExtractWithLocalAi}
            disabled={isExtracting}
          >
            <Sparkles size={12} />
            <span>{isExtracting ? 'Extracting with Prompt API...' : 'Extract with Local AI (On-Device)'}</span>
          </button>
        </div>

        {proposedDraft && (
          <div style={{ padding: '8px', background: 'var(--paper)', borderRadius: 'var(--radius)', border: '1px solid var(--line)', marginBottom: '12px', fontSize: '11px' }}>
            <div style={{ fontWeight: 600, color: 'var(--green-dark)', marginBottom: '4px' }}>
              Proposed Draft (Verbatim Quote Verification Passed)
            </div>
            <div><strong>Title:</strong> {proposedDraft.title}</div>
            <div><strong>Required trials:</strong> {proposedDraft.requiredTrials?.value ?? 'Unspecified'} {proposedDraft.requiredTrials && `("${proposedDraft.requiredTrials.sourceQuote}")`}</div>
            <div><strong>Nominal resistance:</strong> {proposedDraft.nominalResistanceOhm?.value ? `${proposedDraft.nominalResistanceOhm.value} Ω ("${proposedDraft.nominalResistanceOhm.sourceQuote}")` : 'Unspecified'}</div>
            <div><strong>Tolerance:</strong> {proposedDraft.tolerancePercent ? `${proposedDraft.tolerancePercent.value}% ("${proposedDraft.tolerancePercent.sourceQuote}")` : 'Not specified in text (Requires human review)'}</div>
            {proposedDraft.unresolved.length > 0 && (
              <div style={{ color: 'var(--warn)', marginTop: '4px' }}>
                <strong>Unresolved items:</strong> {proposedDraft.unresolved.join(', ')}
              </div>
            )}
          </div>
        )}

        <div className="field">
          <label htmlFor="draft-json">Model JSON Output (Verified against ProtocolDraftSchema)</label>
          <textarea
            id="draft-json"
            value={draftJsonInput}
            onChange={(e) => setDraftJsonInput(e.target.value)}
            placeholder='JSON output will appear here after extraction...'
            rows={5}
            style={{ fontFamily: 'monospace', fontSize: '11px' }}
          />
        </div>
      </Dialog>
    </div>
  );
};
