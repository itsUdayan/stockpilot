import { z } from 'zod';
import { MAX_QUANTITY, MOVEMENT_TYPES } from '../constants.js';
import { objectId } from './productSchemas.js';

const quantity = (min) =>
  z
    .number({ required_error: 'Quantity is required', invalid_type_error: 'Quantity must be a number' })
    .int('Quantity must be a whole number')
    .min(min, `Quantity must be at least ${min}`)
    .max(MAX_QUANTITY, 'Quantity is too large');

const note = z.string().trim().max(200, 'Note must be at most 200 characters');
const reference = z.string().trim().max(50, 'Reference must be at most 50 characters');

export const createMovementSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('IN'), quantity: quantity(1), note: note.optional(), reference: reference.optional() }),
  z.object({ type: z.literal('OUT'), quantity: quantity(1), note: note.optional(), reference: reference.optional() }),
  // A stock count that changes the books should always say why.
  z.object({
    type: z.literal('ADJUST'),
    quantity: quantity(0),
    note: note.min(1, 'Add a reason for the adjustment'),
    reference: reference.optional(),
  }),
]);

export const listMovementsQuerySchema = z.object({
  type: z.enum(MOVEMENT_TYPES).optional(),
  product: objectId.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});
