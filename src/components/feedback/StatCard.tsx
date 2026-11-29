import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
}

export const StatCard: React.FC<StatCardProps> = ({ label, value }) => {
  return (
    <div className="stat">
      <div className="n">{value}</div>
      <div className="label">{label}</div>
    </div>
  );
};
