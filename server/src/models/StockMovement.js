import mongoose from 'mongoose';
import { MOVEMENT_TYPES } from '../constants.js';

const stockMovementSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    type: { type: String, enum: MOVEMENT_TYPES, required: true },
    // What the user entered: units moved for IN/OUT, counted total for ADJUST.
    quantity: { type: Number, required: true, min: 0 },
    // Signed effect on stock (+ for IN, - for OUT, either for ADJUST).
    change: { type: Number, required: true },
    balanceAfter: { type: Number, required: true, min: 0 },
    note: { type: String, trim: true, maxlength: 200, default: '' },
    reference: { type: String, trim: true, maxlength: 50, default: '' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { versionKey: false },
  },
);

stockMovementSchema.index({ product: 1, createdAt: -1 });
stockMovementSchema.index({ createdAt: -1 });

export default mongoose.model('StockMovement', stockMovementSchema);
