import React from 'react';
import { WorkspaceProvider } from '../state/WorkspaceContext';

interface ProvidersProps {
  children: React.ReactNode;
}

export const Providers: React.FC<ProvidersProps> = ({ children }) => {
  return <WorkspaceProvider>{children}</WorkspaceProvider>;
};
