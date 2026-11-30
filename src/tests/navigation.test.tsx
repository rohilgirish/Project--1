import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { WorkspaceProvider } from '../state/WorkspaceContext';
import { OverviewPage } from '../pages/OverviewPage';
import { ProtocolsPage } from '../pages/ProtocolsPage';
import { ExperimentsPage } from '../pages/ExperimentsPage';
import { SettingsPage } from '../pages/SettingsPage';

describe('Production Frontend Navigation & Page Rendering', () => {
  it('renders OverviewPage with experiment records and metrics', async () => {
    render(
      <WorkspaceProvider>
        <MemoryRouter initialEntries={['/overview']}>
          <Routes>
            <Route path="/overview" element={<OverviewPage />} />
          </Routes>
        </MemoryRouter>
      </WorkspaceProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: /Experimental records/i })).toBeDefined();
    expect(screen.getByText(/Recent experiments/i)).toBeDefined();
    expect(screen.queryByText('LT-001')).toBeNull();
    expect(screen.queryByText('LT-002')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Show legacy demo runs/i }));
    expect(screen.getByText('LT-001')).toBeDefined();
    expect(screen.getByText('LT-002')).toBeDefined();
  });

  it('renders ProtocolsPage with P-001 Ohm’s law protocol', async () => {
    render(
      <WorkspaceProvider>
        <MemoryRouter initialEntries={['/protocols']}>
          <Routes>
            <Route path="/protocols" element={<ProtocolsPage />} />
          </Routes>
        </MemoryRouter>
      </WorkspaceProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: /Protocols/i })).toBeDefined();
    expect(screen.getByText(/Verification of Ohm’s law/i)).toBeDefined();
    expect(screen.getByText('P-001')).toBeDefined();
  });

  it('renders ExperimentsPage with search filter and creation trigger', async () => {
    render(
      <WorkspaceProvider>
        <MemoryRouter initialEntries={['/experiments']}>
          <Routes>
            <Route path="/experiments" element={<ExperimentsPage />} />
          </Routes>
        </MemoryRouter>
      </WorkspaceProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: /Experiment library/i })).toBeDefined();
    expect(screen.getByPlaceholderText(/Search experiments/i)).toBeDefined();
    expect(screen.getByRole('button', { name: /New experiment/i })).toBeDefined();
  });

  it('renders SettingsPage with mandatory storage disclaimer and AI status', async () => {
    render(
      <WorkspaceProvider>
        <MemoryRouter initialEntries={['/settings']}>
          <Routes>
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </MemoryRouter>
      </WorkspaceProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: /Settings/i })).toBeDefined();
    expect(screen.getByText(/Inference configuration/i)).toBeDefined();
    expect(screen.getByText(/Storage Encryption & Privacy Notice/i)).toBeDefined();
  });
});
