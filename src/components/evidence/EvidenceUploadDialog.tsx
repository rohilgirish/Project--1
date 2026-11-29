import React, { useState } from 'react';
import { Dialog } from '../feedback/Dialog';

interface EvidenceUploadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAttach: (item: { name: string; type: string; text?: string; dataUrl?: string; step: string }) => void;
  availableSteps?: Array<{ id: string; text: string }>;
}

export const EvidenceUploadDialog: React.FC<EvidenceUploadDialogProps> = ({
  isOpen,
  onClose,
  onAttach,
  availableSteps = [
    { id: 'S1', text: 'S1: Nominal resistor' },
    { id: 'S2', text: 'S2: Instrument configuration' },
    { id: 'S3', text: 'S3: Paired observations' },
    { id: 'S4', text: 'S4: Supporting evidence' },
  ],
}) => {
  const [tab, setTab] = useState<'note' | 'file'>('note');
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [step, setStep] = useState('S4');
  const [fileData, setFileData] = useState<{ name: string; type: string; dataUrl: string } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('File exceeds 2 MB limit for prototype storage.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFileData({
        name: file.name,
        type: file.type || 'application/octet-stream',
        dataUrl: reader.result as string,
      });
      if (!name) setName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = () => {
    if (tab === 'note') {
      if (!name.trim()) return alert('Please enter a note title.');
      onAttach({
        name: name.trim(),
        type: 'text/plain',
        text: text.trim(),
        step,
      });
    } else {
      if (!fileData) return alert('Please select a file.');
      onAttach({
        name: name.trim() || fileData.name,
        type: fileData.type,
        dataUrl: fileData.dataUrl,
        step,
      });
    }

    // Reset and close
    setName('');
    setText('');
    setFileData(null);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      title="Attach experimental evidence"
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={handleSubmit}>
            Attach to run
          </button>
        </>
      }
    >
      <div className="tabs" style={{ marginBottom: '16px' }}>
        <button
          className={tab === 'note' ? 'active' : ''}
          onClick={() => setTab('note')}
          type="button"
        >
          Observation note
        </button>
        <button
          className={tab === 'file' ? 'active' : ''}
          onClick={() => setTab('file')}
          type="button"
        >
          Upload photograph (PNG/JPEG)
        </button>
      </div>

      <div className="field">
        <label htmlFor="evidence-name">Record title</label>
        <input
          id="evidence-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={tab === 'note' ? 'e.g. Bench ambient temperature note' : 'e.g. Multimeter display photograph'}
        />
      </div>

      <div className="field">
        <label htmlFor="evidence-step">Associated protocol step</label>
        <select id="evidence-step" value={step} onChange={(e) => setStep(e.target.value)}>
          {availableSteps.map((s) => (
            <option key={s.id} value={s.id}>
              {s.id}: {s.text}
            </option>
          ))}
        </select>
        <small>Evidence attached to step S4 satisfies documentation requirements.</small>
      </div>

      {tab === 'note' ? (
        <div className="field">
          <label htmlFor="evidence-text">Observation notes</label>
          <textarea
            id="evidence-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Record procedural details, ambient parameters, or observations..."
            rows={4}
          />
        </div>
      ) : (
        <div className="field">
          <label htmlFor="evidence-file">Choose photograph file</label>
          <input
            id="evidence-file"
            type="file"
            accept="image/png,image/jpeg,text/plain"
            onChange={handleFileChange}
          />
          <small>PNG or JPEG up to 2 MB. Stored in local browser storage for Phase 2.</small>
          {fileData && (
            <p className="small ok" style={{ marginTop: '6px', color: 'var(--green)' }}>
              Selected: {fileData.name} ({fileData.type})
            </p>
          )}
        </div>
      )}
    </Dialog>
  );
};
