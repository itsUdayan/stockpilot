import * as productService from '../services/productService.js';
import * as stockService from '../services/stockService.js';

export async function list(req, res) {
  const { items, pagination } = await productService.listProducts(req.validated.query);
  res.json({ success: true, data: items, pagination });
}

export async function categories(req, res) {
  res.json({ success: true, data: await productService.listCategories() });
}

export async function getOne(req, res) {
  res.json({ success: true, data: await productService.getProduct(req.validated.params.id) });
}

export async function create(req, res) {
  const product = await productService.createProduct(req.validated.body);
  res.status(201).json({ success: true, data: product });
}

export async function update(req, res) {
  const product = await productService.updateProduct(req.validated.params.id, req.validated.body);
  res.json({ success: true, data: product });
}

export async function remove(req, res) {
  await productService.deleteProduct(req.validated.params.id);
  res.status(204).end();
}

export async function listMovements(req, res) {
  await productService.getProduct(req.validated.params.id);
  const { items, pagination } = await stockService.listMovements({
    ...req.validated.query,
    product: req.validated.params.id,
  });
  res.json({ success: true, data: items, pagination });
}

export async function addMovement(req, res) {
  const { movement, product } = await stockService.recordMovement(req.validated.params.id, req.validated.body);
  res.status(201).json({ success: true, data: { movement, product } });
}
