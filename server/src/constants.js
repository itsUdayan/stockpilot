export const UNITS = ['pcs', 'box', 'pack', 'kg', 'g', 'l', 'ml'];

/**
 * IN     - goods received (purchase, return from customer)       quantity is added
 * OUT    - goods leaving (sale, damage, internal use)            quantity is removed
 * ADJUST - physical stock count; quantity is the counted total   quantity is replaced
 */
export const MOVEMENT_TYPES = ['IN', 'OUT', 'ADJUST'];

export const MAX_QUANTITY = 1_000_000;
