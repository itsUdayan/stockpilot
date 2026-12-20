import { describe, expect, it } from 'vitest';
import Product from '../src/models/Product.js';
import StockMovement from '../src/models/StockMovement.js';
import { api, createProduct } from './helpers.js';

const move = (productId, body) => api().post(`/api/products/${productId}/movements`).send(body);

describe('Stock movements', () => {
  it('stock IN increases quantity and records the balance', async () => {
    const product = await createProduct({ openingStock: 10 });
    const res = await move(product._id, { type: 'IN', quantity: 5, reference: 'PO-1' });

    expect(res.status).toBe(201);
    expect(res.body.data.product.quantity).toBe(15);
    expect(res.body.data.movement).toMatchObject({ type: 'IN', quantity: 5, change: 5, balanceAfter: 15, reference: 'PO-1' });
  });

  it('stock OUT decreases quantity', async () => {
    const product = await createProduct({ openingStock: 10 });
    const res = await move(product._id, { type: 'OUT', quantity: 4, note: 'Sale' });

    expect(res.status).toBe(201);
    expect(res.body.data.movement).toMatchObject({ change: -4, balanceAfter: 6 });
  });

  it('refuses to sell more than is in stock and leaves the quantity unchanged', async () => {
    const product = await createProduct({ openingStock: 3 });
    const res = await move(product._id, { type: 'OUT', quantity: 5 });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/only 3 pcs available/);
    expect((await Product.findById(product._id)).quantity).toBe(3);
  });

  it('never oversells under concurrent requests', async () => {
    const product = await createProduct({ openingStock: 5 });

    // Ten simultaneous sales of 1 unit against 5 in stock.
    const results = await Promise.all(Array.from({ length: 10 }, () => move(product._id, { type: 'OUT', quantity: 1 })));

    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409)).toHaveLength(5);
    expect((await Product.findById(product._id)).quantity).toBe(0);
    expect(await StockMovement.countDocuments({ product: product._id, type: 'OUT' })).toBe(5);
  });

  it('ADJUST sets the counted quantity, records the signed difference and requires a reason', async () => {
    const product = await createProduct({ openingStock: 20 });

    const missingReason = await move(product._id, { type: 'ADJUST', quantity: 18 });
    expect(missingReason.status).toBe(400);
    expect(missingReason.body.details[0].field).toBe('note');

    const res = await move(product._id, { type: 'ADJUST', quantity: 18, note: 'Two damaged' });
    expect(res.status).toBe(201);
    expect(res.body.data.product.quantity).toBe(18);
    expect(res.body.data.movement).toMatchObject({ change: -2, balanceAfter: 18 });
  });

  it('validates movement payloads', async () => {
    const product = await createProduct();

    expect((await move(product._id, { type: 'GIFT', quantity: 1 })).status).toBe(400);
    expect((await move(product._id, { type: 'IN', quantity: 0 })).status).toBe(400);
    expect((await move(product._id, { type: 'IN', quantity: 1.5 })).status).toBe(400);
    expect((await move(product._id, { type: 'IN', quantity: '3' })).status).toBe(400);
  });

  it('returns 404 when the product does not exist', async () => {
    const res = await move('507f1f77bcf86cd799439011', { type: 'IN', quantity: 1 });
    expect(res.status).toBe(404);
  });

  it('lists history per product and globally with type filters, newest first', async () => {
    const a = await createProduct({ openingStock: 10 });
    const b = await createProduct({ openingStock: 10 });
    await move(a._id, { type: 'OUT', quantity: 1 });
    await move(b._id, { type: 'OUT', quantity: 2 });

    const perProduct = await api().get(`/api/products/${a._id}/movements`);
    expect(perProduct.body.data.map((m) => m.change)).toEqual([-1, 10]);

    const outs = await api().get('/api/movements?type=OUT');
    expect(outs.body.data).toHaveLength(2);
    expect(outs.body.data[0].product).toMatchObject({ sku: b.sku });
  });
});

describe('Dashboard', () => {
  it('summarises stock value, low stock and categories', async () => {
    await createProduct({ category: 'A', costPrice: 10, sellingPrice: 15, openingStock: 10, reorderLevel: 2 });
    await createProduct({ category: 'A', costPrice: 5, sellingPrice: 8, openingStock: 1, reorderLevel: 3 });
    await createProduct({ category: 'B', costPrice: 100, sellingPrice: 120, openingStock: 0 });

    const res = await api().get('/api/dashboard');

    expect(res.status).toBe(200);
    expect(res.body.data.totals).toEqual({
      productCount: 3,
      totalUnits: 11,
      stockValue: 105,
      retailValue: 158,
      potentialProfit: 53,
      lowStock: 1,
      outOfStock: 1,
    });
    expect(res.body.data.reorderList).toHaveLength(2);
    expect(res.body.data.categories[0]).toEqual({ category: 'A', products: 2, units: 11, value: 105 });
    expect(res.body.data.recentMovements).toHaveLength(2);
  });

  it('handles an empty inventory', async () => {
    const res = await api().get('/api/dashboard');
    expect(res.body.data.totals.productCount).toBe(0);
    expect(res.body.data.reorderList).toEqual([]);
  });
});
