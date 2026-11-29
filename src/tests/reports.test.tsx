import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { WorkspaceProvider } from '../state/WorkspaceContext';
import { ReportsPage } from '../pages/ReportsPage';

describe('ReportsPage Component', () => {
  it('renders Reproducibility Passport with mandatory scientific integrity disclaimer', () => {
    render(
      <WorkspaceProvider>
        <MemoryRouter initialEntries={['/reports']}>
          <Routes>
            <Route path="/reports" element={<ReportsPage />} />
          </Routes>
        </MemoryRouter>
      </WorkspaceProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: /Reproducibility passports/i })).toBeDefined();
    expect(screen.getByText(/Scientific Integrity Disclaimer/i)).toBeDefined();
    expect(
      screen.getByText(
        /This report describes recorded documentation.*It does not certify that the experiment was performed correctly or is reproducible/i
      )
    ).toBeDefined();
    expect(screen.getByRole('button', { name: /Export JSON/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Print \/ save PDF/i })).toBeDefined();
  });
});
