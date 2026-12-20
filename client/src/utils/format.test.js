import { describe, expect, it } from 'vitest';
import { formatChange, formatCurrency, marginPercent } from './format.js';

describe('format helpers', () => {
  it('formats rupees with Indian digit grouping', () => {
    expect(formatCurrency(123456.5)).toBe('₹1,23,456.50');
  });

  it('prefixes positive changes with a plus sign', () => {
    expect(formatChange(5)).toBe('+5');
    expect(formatChange(-3)).toBe('-3');
    expect(formatChange(0)).toBe('0');
  });

  it('computes margin as a percentage of selling price', () => {
    expect(marginPercent(75, 100)).toBe(25);
    expect(marginPercent(10, 0)).toBe(0);
  });
});
