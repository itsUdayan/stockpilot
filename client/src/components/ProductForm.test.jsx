import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ProductForm, { validateProduct } from './ProductForm.jsx';

const valid = {
  name: 'Green Tea',
  sku: 'BEV-GT-1',
  category: 'Beverages',
  unit: 'pcs',
  costPrice: '99.50',
  sellingPrice: '140',
  reorderLevel: '5',
  openingStock: '0',
  supplier: '',
  description: '',
};

describe('validateProduct', () => {
  it('accepts valid values', () => {
    expect(validateProduct(valid, { isNew: true })).toEqual({});
  });

  it('flags bad SKUs, prices and quantities', () => {
    const errors = validateProduct(
      { ...valid, sku: 'a b', costPrice: '-1', sellingPrice: '1.999', reorderLevel: '2.5', openingStock: 'x' },
      { isNew: true },
    );
    expect(Object.keys(errors).sort()).toEqual(['costPrice', 'openingStock', 'reorderLevel', 'sellingPrice', 'sku']);
  });

  it('ignores opening stock when editing', () => {
    expect(validateProduct({ ...valid, openingStock: 'x' }, { isNew: false })).toEqual({});
  });
});

describe('<ProductForm />', () => {
  it('converts numeric fields before submitting a new product', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<ProductForm onSubmit={onSubmit} submitLabel="Create" />);

    await userEvent.type(screen.getByLabelText(/Product name/), 'Green Tea');
    await userEvent.type(screen.getByLabelText(/SKU/), 'bev-gt-1');
    await userEvent.type(screen.getByLabelText(/Category/), 'Beverages');
    await userEvent.type(screen.getByLabelText(/Cost price/), '99.5');
    await userEvent.type(screen.getByLabelText(/Selling price/), '140');
    await userEvent.clear(screen.getByLabelText('Opening stock'));
    await userEvent.type(screen.getByLabelText('Opening stock'), '24');
    await userEvent.click(screen.getByRole('button', { name: 'Create' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Green Tea', costPrice: 99.5, sellingPrice: 140, reorderLevel: 5, openingStock: 24 }),
    );
  });

  it('hides opening stock and omits it from the payload when editing', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<ProductForm initialValues={{ ...valid, costPrice: 99.5, sellingPrice: 140, reorderLevel: 5 }} onSubmit={onSubmit} />);

    expect(screen.queryByLabelText('Opening stock')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('openingStock');
  });

  it('warns when selling below cost', async () => {
    render(<ProductForm initialValues={{ ...valid, costPrice: 150, sellingPrice: 100 }} onSubmit={vi.fn()} />);
    expect(screen.getByText(/selling price is lower than the cost price/)).toBeInTheDocument();
  });
});
