import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Save, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { Tag } from '../components/feedback/Tag';
import { Discipline, ProtocolStep } from '../domain/models/types';

export const ProtocolEditorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { getProtocol, updateProtocol } = useWorkspace();
  const navigate = useNavigate();

  const protocol = getProtocol(id || '');

  const [title, setTitle] = useState(protocol?.title || '');
  const [discipline, setDiscipline] = useState<Discipline>(protocol?.discipline || 'Physics');
  const [description, setDescription] = useState(protocol?.description || '');
  const [nominal, setNominal] = useState(String(protocol?.nominal ?? 220));
  const [formula, setFormula] = useState(protocol?.formula || '');
  const [target, setTarget] = useState(protocol?.target !== undefined ? String(protocol.target) : '');
  const [tolerance, setTolerance] = useState(protocol?.tolerance !== undefined ? String(protocol.tolerance) : '');
  const [unit, setUnit] = useState(protocol?.unit || '');
  const [fields, setFields] = useState(protocol?.fields ? protocol.fields.join(', ') : '');
  const [requiredTrials, setRequiredTrials] = useState(String(protocol?.requiredTrials || 3));
  const [steps, setSteps] = useState<ProtocolStep[]>(protocol?.steps || []);

  if (!protocol) {
    return (
      <div className="section" style={{ textAlign: 'center', padding: '40px 20px' }}>
        <h2>Protocol not found</h2>
        <p className="muted" style={{ margin: '10px 0 20px' }}>
          The requested protocol "{id}" does not exist in local workspace.
        </p>
        <Link to="/protocols" className="btn primary">
          Back to protocols
        </Link>
      </div>
    );
  }

  const handleSave = () => {
    updateProtocol({
      ...protocol,
      title: title.trim(),
      discipline,
      description: description.trim(),
      nominal: nominal.trim() ? Number(nominal) : undefined,
      formula: formula.trim() || undefined,
      target: target.trim() ? Number(target) : undefined,
      tolerance: tolerance.trim() ? Number(tolerance) : undefined,
      unit: unit.trim() || undefined,
      fields: fields.trim() ? fields.split(',').map((f) => f.trim()).filter(Boolean) : undefined,
      requiredTrials: Number(requiredTrials) || 3,
      steps,
    });
    navigate('/protocols');
  };

  const handleAddStep = () => {
    const nextStepId = `S${steps.length + 1}`;
    setSteps([
      ...steps,
      {
        id: nextStepId,
        text: 'Document observation or measurement requirement.',
        kind: 'general',
      },
    ]);
  };

  const handleRemoveStep = (stepId: string) => {
    setSteps(steps.filter((s) => s.id !== stepId));
  };

  const handleUpdateStepText = (stepId: string, text: string) => {
    setSteps(steps.map((s) => (s.id === stepId ? { ...s, text } : s)));
  };

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="crumb" style={{ marginBottom: '6px' }}>
            <Link to="/protocols">Protocols</Link>
            <span>/</span>
            <strong>{protocol.id}</strong>
          </div>
          <h1>{title || protocol.title}</h1>
          <p>Version {protocol.version} · {protocol.discipline}</p>
        </div>

        <div className="btns">
          <Link to="/protocols" className="btn ghost">
            <ArrowLeft size={14} />
            <span>Back</span>
          </Link>

          <button className="btn primary" onClick={handleSave}>
            <Save size={14} />
            <span>Save protocol</span>
          </button>
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Protocol specification</h2>
          <Tag variant="blue">{protocol.id}</Tag>
        </div>

        <div className="field">
          <label htmlFor="edit-title">Title</label>
          <input
            id="edit-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="grid2">
          <div className="field">
            <label htmlFor="edit-discipline">Discipline</label>
            <select
              id="edit-discipline"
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
            <label htmlFor="edit-trials">Required observations / trials</label>
            <input
              id="edit-trials"
              type="number"
              value={requiredTrials}
              onChange={(e) => setRequiredTrials(e.target.value)}
            />
          </div>
        </div>

        <div className="grid2">
          <div className="field">
            <label htmlFor="edit-formula">Governing Equation / Formula</label>
            <input
              id="edit-formula"
              type="text"
              value={formula}
              onChange={(e) => setFormula(e.target.value)}
              placeholder="e.g. g = 4π²L / T² or R = V / I"
            />
          </div>

          <div className="field">
            <label htmlFor="edit-unit">Calculated Result Unit</label>
            <input
              id="edit-unit"
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="e.g. m/s², Ω, Pa, mg/L"
            />
          </div>
        </div>

        <div className="grid2">
          <div className="field">
            <label htmlFor="edit-target">Target Reference Value</label>
            <input
              id="edit-target"
              type="number"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="e.g. 9.81 or 220"
            />
          </div>

          <div className="field">
            <label htmlFor="edit-tolerance">Tolerance (±)</label>
            <input
              id="edit-tolerance"
              type="number"
              value={tolerance}
              onChange={(e) => setTolerance(e.target.value)}
              placeholder="e.g. 5"
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="edit-fields">Observation Parameter Fields (comma separated)</label>
          <input
            id="edit-fields"
            type="text"
            value={fields}
            onChange={(e) => setFields(e.target.value)}
            placeholder="e.g. Length (m), Period (s) or Voltage (V), Current (mA)"
          />
        </div>

        {protocol.nominal !== undefined && (
          <div className="field">
            <label htmlFor="edit-nominal">Legacy Nominal resistance (Ω)</label>
            <input
              id="edit-nominal"
              type="number"
              value={nominal}
              onChange={(e) => setNominal(e.target.value)}
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="edit-desc">Description</label>
          <textarea
            id="edit-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Requirements & procedure steps</h2>
          <button className="btn ghost" onClick={handleAddStep} style={{ fontSize: '12px' }}>
            <Plus size={13} />
            <span>Add step</span>
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '60px' }}>Step</th>
                <th>Requirement Description</th>
                <th style={{ width: '120px' }}>Kind</th>
                <th style={{ width: '50px' }}></th>
              </tr>
            </thead>
            <tbody>
              {steps.map((s) => (
                <tr key={s.id}>
                  <td className="mono" style={{ fontWeight: 600 }}>
                    {s.id}
                  </td>
                  <td>
                    <input
                      type="text"
                      value={s.text}
                      onChange={(e) => handleUpdateStepText(s.id, e.target.value)}
                    />
                  </td>
                  <td>
                    <Tag variant="default">{s.kind}</Tag>
                  </td>
                  <td>
                    <button
                      className="iconbtn danger-text"
                      onClick={() => handleRemoveStep(s.id)}
                      aria-label={`Remove step ${s.id}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
