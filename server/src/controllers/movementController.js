import * as stockService from '../services/stockService.js';

export async function list(req, res) {
  const { items, pagination } = await stockService.listMovements(req.validated.query);
  res.json({ success: true, data: items, pagination });
}
