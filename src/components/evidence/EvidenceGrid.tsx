import React from 'react';
import { EvidenceItem } from '../../domain/models/types';
import { EvidenceCard } from './EvidenceCard';

interface EvidenceGridProps {
  items: EvidenceItem[];
  onDelete?: (id: string) => void;
}

export const EvidenceGrid: React.FC<EvidenceGridProps> = ({ items, onDelete }) => {
  if (items.length === 0) {
    return (
      <div className="section" style={{ textAlign: 'center', padding: '36px 20px' }}>
        <p className="muted">No supporting evidence attached to this record.</p>
      </div>
    );
  }

  return (
    <div className="evidence-grid">
      {items.map((item) => (
        <EvidenceCard
          key={item.id}
          item={item}
          onDelete={onDelete ? () => onDelete(item.id) : undefined}
        />
      ))}
    </div>
  );
};
