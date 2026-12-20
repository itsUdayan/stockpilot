export const UNITS = ['pcs', 'box', 'pack', 'kg', 'g', 'l', 'ml'];

export const MOVEMENT_TYPES = {
  IN: { label: 'Stock in', verb: 'Received' },
  OUT: { label: 'Stock out', verb: 'Removed' },
  ADJUST: { label: 'Adjustment', verb: 'Counted' },
};

export const STOCK_STATUS = {
  ok: { label: 'In stock', className: 'badge-ok' },
  low: { label: 'Low stock', className: 'badge-low' },
  out: { label: 'Out of stock', className: 'badge-out' },
};
