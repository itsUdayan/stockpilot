const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const number = new Intl.NumberFormat('en-IN');
const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export const formatCurrency = (value) => currency.format(value ?? 0);

export const formatNumber = (value) => number.format(value ?? 0);

export function formatDateTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateTime.format(date);
}

/** "+5", "-3", "0" */
export const formatChange = (value) => (value > 0 ? `+${formatNumber(value)}` : formatNumber(value));

export function marginPercent(costPrice, sellingPrice) {
  if (!sellingPrice) return 0;
  return Math.round(((sellingPrice - costPrice) / sellingPrice) * 100);
}
