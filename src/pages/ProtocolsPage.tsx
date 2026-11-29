import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { Tag } from '../components/feedback/Tag';
import { Dialog } from '../components/feedback/Dialog';
import { Discipline } from '../domain/models/types';

export const ProtocolsPage: React.FC = () => {
  const { state, createProtocol } = useWorkspace();
  const navigate = useNavigate();
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [discipline, setDiscipline] = useState<Discipline>('Physics');
  const [description, setDescription] = useState('');
  const [nominal, setNominal] = useState('220');
  const [requiredTrials, setRequiredTrials] = useState('3');

  const handleCreate = () => {
    if (!title.trim()) return alert('Please enter a protocol title.');
    const proto = createProtocol({
      title: title.trim(),
      discipline,
      version: '1.0',
      description: description.trim() || 'Laboratory experimental protocol specification.',
      steps: [
        { id: 'S1', text: `Record the nominal resistor value (${nominal} Ω).`, kind: 'resistor' },
        { id: 'S2', text: 'Document instrument range and configuration.', kind: 'settings' },
        { id: 'S3', text: `Record ${requiredTrials} paired voltage/current observations.`, kind: 'trials' },
        { id: 'S4', text: 'Attach supporting experimental observations or evidence.', kind: 'evidence' },
      ],
      requiredTrials: Number(requiredTrials) || 3,
      nominal: Number(nominal) || 220,
    });
    setIsNewOpen(false);
    navigate(`/protocols/${proto.id}`);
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
          <button className="btn primary" onClick={() => setIsNewOpen(true)}>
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
    </div>
  );
};
