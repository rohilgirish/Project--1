import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MeasureTable } from '../components/scientific/MeasureTable';

describe('MeasureTable Component', () => {
  const mockMeasurements = [
    { id: 'm1', v: '2.00', i: '9.10' },
    { id: 'm2', v: '', i: '' },
  ];

  it('renders trial rows and calculates resistance: V=2.00V, I=9.10mA => 219.78 ohm', () => {
    const handleUpdate = vi.fn();
    const handleAdd = vi.fn();
    const handleRemove = vi.fn();

    render(
      <MeasureTable
        measurements={mockMeasurements}
        onUpdate={handleUpdate}
        onAdd={handleAdd}
        onRemove={handleRemove}
      />
    );

    expect(screen.getByText('01')).toBeDefined();
    expect(screen.getByText('219.78')).toBeDefined();
    expect(screen.getByText('—')).toBeDefined();
  });

  it('triggers onUpdate when user enters new voltage or current', () => {
    const handleUpdate = vi.fn();
    const handleAdd = vi.fn();
    const handleRemove = vi.fn();

    render(
      <MeasureTable
        measurements={mockMeasurements}
        onUpdate={handleUpdate}
        onAdd={handleAdd}
        onRemove={handleRemove}
      />
    );

    const voltageInput = screen.getByLabelText('Trial 1 voltage in volts');
    fireEvent.change(voltageInput, { target: { value: '3.00' } });

    expect(handleUpdate).toHaveBeenCalledWith('m1', 'v', '3.00');
  });

  it('triggers onAdd when clicking Add trial button', () => {
    const handleUpdate = vi.fn();
    const handleAdd = vi.fn();
    const handleRemove = vi.fn();

    render(
      <MeasureTable
        measurements={mockMeasurements}
        onUpdate={handleUpdate}
        onAdd={handleAdd}
        onRemove={handleRemove}
      />
    );

    const addButton = screen.getByRole('button', { name: /Add trial/i });
    fireEvent.click(addButton);

    expect(handleAdd).toHaveBeenCalledTimes(1);
  });
});
