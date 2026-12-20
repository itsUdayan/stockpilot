import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';
import AppError from '../utils/AppError.js';

/**
 * Applies the movement to the product's quantity with a single atomic MongoDB
 * update, so two simultaneous sales can never oversell or lose an update.
 * Returns { product, previousQuantity }.
 */
async function applyToStock(productId, type, quantity) {
  if (type === 'IN') {
    const product = await Product.findByIdAndUpdate(productId, { $inc: { quantity } }, { new: true });
    if (!product) throw new AppError(404, 'Product not found');
    return { product, previousQuantity: product.quantity - quantity };
  }

  if (type === 'OUT') {
    // The quantity condition makes the check and the decrement one atomic step.
    const product = await Product.findOneAndUpdate(
      { _id: productId, quantity: { $gte: quantity } },
      { $inc: { quantity: -quantity } },
      { new: true },
    );
    if (product) return { product, previousQuantity: product.quantity + quantity };

    const existing = await Product.findById(productId).select('quantity unit');
    if (!existing) throw new AppError(404, 'Product not found');
    throw new AppError(409, `Not enough stock: only ${existing.quantity} ${existing.unit} available`, [
      { field: 'quantity', message: `Only ${existing.quantity} ${existing.unit} available` },
    ]);
  }

  // ADJUST: set the counted value; `new: false` returns the document as it was
  // before the update, which gives the previous quantity atomically.
  const product = await Product.findByIdAndUpdate(productId, { $set: { quantity } }, { new: false });
  if (!product) throw new AppError(404, 'Product not found');
  const previousQuantity = product.quantity;
  product.quantity = quantity;
  return { product, previousQuantity };
}

export async function recordMovement(productId, { type, quantity, note = '', reference = '' }) {
  const { product, previousQuantity } = await applyToStock(productId, type, quantity);
  const change = product.quantity - previousQuantity;

  try {
    const movement = await StockMovement.create({
      product: product._id,
      type,
      quantity,
      change,
      balanceAfter: product.quantity,
      note,
      reference,
    });
    return { movement, product };
  } catch (err) {
    // Roll the stock change back so quantity and history never disagree.
    await Product.updateOne({ _id: product._id }, { $inc: { quantity: -change } });
    throw err;
  }
}

export async function listMovements({ type, product, page, limit }) {
  const filter = {};
  if (type) filter.type = type;
  if (product) filter.product = product;

  const [items, total] = await Promise.all([
    StockMovement.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('product', 'name sku unit'),
    StockMovement.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}
