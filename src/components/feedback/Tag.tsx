import React from 'react';

export type TagVariant = 'default' | 'ok' | 'warn' | 'error' | 'blue';

interface TagProps {
  children: React.ReactNode;
  variant?: TagVariant;
  className?: string;
}

export const Tag: React.FC<TagProps> = ({ children, variant = 'default', className = '' }) => {
  const variantClass = variant !== 'default' ? `tag ${variant}` : 'tag';
  return <span className={`${variantClass} ${className}`}>{children}</span>;
};
