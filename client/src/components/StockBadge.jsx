import { STOCK_STATUS } from '../utils/constants.js';

export default function StockBadge({ status }) {
  const config = STOCK_STATUS[status] ?? STOCK_STATUS.ok;
  return <span className={`badge ${config.className}`}>{config.label}</span>;
}
