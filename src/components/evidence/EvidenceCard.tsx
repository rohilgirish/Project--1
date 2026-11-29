import React from 'react';
import { FileText, Trash2 } from 'lucide-react';
import { EvidenceItem } from '../../domain/models/types';
import { Tag } from '../feedback/Tag';

interface EvidenceCardProps {
  item: EvidenceItem;
  onDelete?: () => void;
}

export const EvidenceCard: React.FC<EvidenceCardProps> = ({ item, onDelete }) => {
  const isImage = item.type.startsWith('image/');

  return (
    <div className="evidence">
      <div className="preview">
        {isImage && item.dataUrl ? (
          <img src={item.dataUrl} alt={item.name} />
        ) : item.text ? (
          <div className="preview-text">{item.text}</div>
        ) : (
          <div style={{ color: 'var(--muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            <FileText size={24} />
            <span style={{ fontSize: '11px' }}>Text Document</span>
          </div>
        )}
      </div>

      <div className="body">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
            <Tag variant="blue">{item.step}</Tag>
            <span className="small muted">
              {new Date(item.created).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </span>
          </div>

          <h3 title={item.name}>{item.name}</h3>
          <p>{item.type}</p>
        </div>

        {onDelete && (
          <div className="btns" style={{ marginTop: '8px', justifyContent: 'flex-end' }}>
            <button className="iconbtn danger-text" onClick={onDelete} aria-label={`Delete ${item.name}`}>
              <Trash2 size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
