import React from 'react';

interface CalloutProps {
  children: React.ReactNode;
  variant?: 'default' | 'warn' | 'error';
  style?: React.CSSProperties;
}

export const Callout: React.FC<CalloutProps> = ({ children, variant = 'default', style }) => {
  const variantClass = variant !== 'default' ? `callout ${variant}` : 'callout';
  return (
    <div className={variantClass} style={style}>
      {children}
    </div>
  );
};
