import { z } from 'zod';
import { MAX_QUANTITY, UNITS } from '../constants.js';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

const money = (label) =>
  z
    .number({ required_error: `${label} is required`, invalid_type_error: `${label} must be a number` })
    .min(0, `${label} cannot be negative`)
    .max(10_000_000, `${label} is too large`)
    .transform((value) => Math.round(value * 100) / 100);

const wholeNumber = (label) =>
  z
    .number({ invalid_type_error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(0, `${label} cannot be negative`)
    .max(MAX_QUANTITY, `${label} is too large`);

const fields = {
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120, 'Name is too long'),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,20}$/, 'SKU must be 3-20 letters, numbers or dashes'),
  category: z.string().trim().min(1, 'Category is required').max(50, 'Category is too long'),
  unit: z.enum(UNITS, { errorMap: () => ({ message: `Unit must be one of: ${UNITS.join(', ')}` }) }),
  costPrice: money('Cost price'),
  sellingPrice: money('Selling price'),
  reorderLevel: wholeNumber('Reorder level'),
  supplier: z.string().trim().max(100, 'Supplier is too long'),
  description: z.string().trim().max(500, 'Description must be at most 500 characters'),
};

export const idParamSchema = z.object({ id: objectId });

export const createProductSchema = z
  .object({ ...fields, openingStock: wholeNumber('Opening stock') })
  .partial()
  .required({ name: true, sku: true, category: true, costPrice: true, sellingPrice: true });

export const updateProductSchema = z
  .object({
    ...fields,
    quantity: z.undefined({
      invalid_type_error: 'Quantity can only be changed by recording a stock movement',
    }),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'Provide at least one field to update' });

export const listProductsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(50).optional(),
  stock: z.enum(['low', 'out']).optional(),
  sort: z.enum(['name', 'quantity', 'newest', 'updated']).default('name'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
