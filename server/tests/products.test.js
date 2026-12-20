import { describe, expect, it } from 'vitest';
import StockMovement from '../src/models/StockMovement.js';
import { api, createProduct } from './helpers.js';

describe('Products API', () => {
  it('creates a product, normalises the SKU and records opening stock', async () => {
    const res = await api()
      .post('/api/products')
      .send({ name: 'Green Tea', sku: ' bev-gt-1 ', category: 'Beverages', costPrice: 99.999, sellingPrice: 140, openingStock: 12 });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ sku: 'BEV-GT-1', quantity: 12, costPrice: 100, stockStatus: 'ok' });

    const movements = await StockMovement.find({ product: res.body.data._id });
    expect(movements).toHaveLength(1);
    expect(movements[0]).toMatchObject({ type: 'IN', change: 12, balanceAfter: 12, note: 'Opening stock' });
  });

  it('does not create a movement when there is no opening stock', async () => {
    const product = await createProduct();
    expect(product.quantity).toBe(0);
    expect(product.stockStatus).toBe('out');
    expect(await StockMovement.countDocuments()).toBe(0);
  });

  it('validates input with field-level messages', async () => {
    const res = await api()
      .post('/api/products')
      .send({ name: 'X', sku: 'a b', costPrice: -1, sellingPrice: 'free', reorderLevel: 2.5 });

    expect(res.status).toBe(400);
    const fields = res.body.details.map((d) => d.field);
    expect(fields).toEqual(
      expect.arrayContaining(['name', 'sku', 'category', 'costPrice', 'sellingPrice', 'reorderLevel']),
    );
  });

  it('rejects duplicate SKUs with 409 regardless of case', async () => {
    await createProduct({ sku: 'DUP-1' });
    const res = await api()
      .post('/api/products')
      .send({ name: 'Another', sku: 'dup-1', category: 'Testing', costPrice: 1, sellingPrice: 2 });

    expect(res.status).toBe(409);
    expect(res.body.details[0].field).toBe('sku');
  });

  it('updates product details but refuses direct quantity edits', async () => {
    const product = await createProduct();

    const updated = await api().patch(`/api/products/${product._id}`).send({ sellingPrice: 20, supplier: 'New Supplier' });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({ sellingPrice: 20, supplier: 'New Supplier' });

    const quantityEdit = await api().patch(`/api/products/${product._id}`).send({ quantity: 500 });
    expect(quantityEdit.status).toBe(400);
    expect(quantityEdit.body.details[0].message).toMatch(/stock movement/);
  });

  it('lists with search, category, stock filters and pagination', async () => {
    await createProduct({ name: 'Apple Juice', category: 'Beverages', openingStock: 50 });
    await createProduct({ name: 'Mango Juice', category: 'Beverages', openingStock: 2, reorderLevel: 5 });
    await createProduct({ name: 'Notebook', category: 'Stationery', openingStock: 0 });

    const search = await api().get('/api/products?search=juice');
    expect(search.body.data).toHaveLength(2);

    const category = await api().get('/api/products?category=Stationery');
    expect(category.body.data.map((p) => p.name)).toEqual(['Notebook']);

    const low = await api().get('/api/products?stock=low&sort=quantity');
    expect(low.body.data.map((p) => p.name)).toEqual(['Notebook', 'Mango Juice']);

    const out = await api().get('/api/products?stock=out');
    expect(out.body.data.map((p) => p.name)).toEqual(['Notebook']);

    const paged = await api().get('/api/products?limit=2&page=2');
    expect(paged.body.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
    expect(paged.body.data).toHaveLength(1);
  });

  it('returns distinct categories in alphabetical order', async () => {
    await createProduct({ category: 'Stationery' });
    await createProduct({ category: 'Beverages' });
    await createProduct({ category: 'Beverages' });

    const res = await api().get('/api/products/categories');
    expect(res.body.data).toEqual(['Beverages', 'Stationery']);
  });

  it('deletes a product together with its stock history', async () => {
    const product = await createProduct({ openingStock: 5 });

    expect((await api().delete(`/api/products/${product._id}`)).status).toBe(204);
    expect((await api().get(`/api/products/${product._id}`)).status).toBe(404);
    expect(await StockMovement.countDocuments({ product: product._id })).toBe(0);
  });

  it('returns 400 for malformed ids and 404 for unknown ones', async () => {
    expect((await api().get('/api/products/not-an-id')).status).toBe(400);
    expect((await api().get('/api/products/507f1f77bcf86cd799439011')).status).toBe(404);
  });
});
