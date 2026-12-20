import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import MovementForm, { projectedBalance, validateMovement } from './MovementForm.jsx';

const product = { _id: 'p1', quantity: 10, unit: 'pcs' };

describe('projectedBalance', () => {
  it('adds, subtracts or replaces depending on the movement type', () => {
    expect(projectedBalance('IN', '5', 10)).toBe(15);
    expect(projectedBalance('OUT', '4', 10)).toBe(6);
    expect(projectedBalance('ADJUST', '7', 10)).toBe(7);
  });

  it('returns null for incomplete input', () => {
    expect(projectedBalance('IN', '', 10)).toBeNull();
    expect(projectedBalance('IN', '2.5', 10)).toBeNull();
  });
});

describe('validateMovement', () => {
  it('blocks selling more than is in stock', () => {
    expect(validateMovement({ type: 'OUT', quantity: '11', note: '' }, 10).quantity).toMatch(/Only 10 pcs/);
    expect(validateMovement({ type: 'OUT', quantity: '10', note: '' }, 10)).toEqual({});
  });

  it('requires whole numbers of at least 1 for IN and OUT', () => {
    expect(validateMovement({ type: 'IN', quantity: '0', note: '' }, 10).quantity).toBeDefined();
    expect(validateMovement({ type: 'IN', quantity: '1.5', note: '' }, 10).quantity).toBeDefined();
  });

  it('allows counting zero but requires a reason for adjustments', () => {
    const errors = validateMovement({ type: 'ADJUST', quantity: '0', note: '  ' }, 10);
    expect(errors.quantity).toBeUndefined();
    expect(errors.note).toBeDefined();
  });
});

describe('<MovementForm />', () => {
  it('shows the projected balance while typing', async () => {
    render(<MovementForm product={product} onSubmit={vi.fn()} />);
    await userEvent.type(screen.getByLabelText(/Quantity/), '3');
    expect(screen.getByText('New balance: 7 pcs')).toBeInTheDocument();
  });

  it('does not submit an oversell and shows why', async () => {
    const onSubmit = vi.fn();
    render(<MovementForm product={product} onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText(/Quantity/), '25');
    await userEvent.click(screen.getByRole('button', { name: /Record stock out/ }));

    expect(screen.getByText('Only 10 pcs in stock')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a numeric quantity and resets after success', async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(<MovementForm product={product} onSubmit={onSubmit} />);

    await userEvent.click(screen.getByLabelText('Stock in'));
    await userEvent.type(screen.getByLabelText(/Quantity/), '12');
    await userEvent.type(screen.getByLabelText('Reference'), 'PO-7');
    await userEvent.click(screen.getByRole('button', { name: /Record stock in/ }));

    expect(onSubmit).toHaveBeenCalledWith({ type: 'IN', quantity: 12, note: '', reference: 'PO-7' });
    expect(screen.getByLabelText(/Quantity/)).toHaveValue('');
  });
});
