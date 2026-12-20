import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();
export const api = () => request(app);

let counter = 0;

export async function createProduct(overrides = {}) {
  counter += 1;
  const res = await api()
    .post('/api/products')
    .send({
      name: `Test Product ${counter}`,
      sku: `TST-${counter}`,
      category: 'Testing',
      costPrice: 10,
      sellingPrice: 15,
      reorderLevel: 5,
      ...overrides,
    });
  if (res.status !== 201) throw new Error(`createProduct failed: ${JSON.stringify(res.body)}`);
  return res.body.data;
}
