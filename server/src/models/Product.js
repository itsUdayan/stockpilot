import mongoose from 'mongoose';
import { UNITS } from '../constants.js';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9-]{3,20}$/, 'SKU must be 3-20 letters, numbers or dashes'],
    },
    category: { type: String, required: true, trim: true, maxlength: 50 },
    unit: { type: String, enum: UNITS, default: 'pcs' },
    costPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    // Only changed through stock movements so every change has an audit record.
    quantity: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot go below zero'],
      validate: { validator: Number.isInteger, message: 'Quantity must be a whole number' },
    },
    reorderLevel: {
      type: Number,
      default: 5,
      min: 0,
      validate: { validator: Number.isInteger, message: 'Reorder level must be a whole number' },
    },
    supplier: { type: String, trim: true, maxlength: 100, default: '' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false },
  },
);

productSchema.virtual('stockStatus').get(function stockStatus() {
  if (this.quantity === 0) return 'out';
  if (this.quantity <= this.reorderLevel) return 'low';
  return 'ok';
});

productSchema.index({ category: 1 });
productSchema.index({ name: 1 });

export default mongoose.model('Product', productSchema);
