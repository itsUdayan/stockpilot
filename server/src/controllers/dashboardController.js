import * as dashboardService from '../services/dashboardService.js';

export async function summary(req, res) {
  res.json({ success: true, data: await dashboardService.getSummary() });
}
