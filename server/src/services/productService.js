import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';
import AppError from '../utils/AppError.js';

const SORT_OPTIONS = {
  name: { name: 1 },
  quantity: { quantity: 1, name: 1 },
  newest: { createdAt: -1 },
  updated: { updatedAt: -1 },
};

const NEEDS_REORDER = { $expr: { $lte: ['$quantity', '$reorderLevel'] } };

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listProducts({ search, category, stock, sort, page, limit }) {
  const filter = {};
  if (category) filter.category = category;
  if (stock === 'low') Object.assign(filter, NEEDS_REORDER);
  if (stock === 'out') filter.quantity = 0;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { sku: pattern }, { supplier: pattern }];
  }

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort(SORT_OPTIONS[sort])
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function listCategories() {
  const categories = await Product.distinct('category');
  return categories.sort((a, b) => a.localeCompare(b));
}

export async function getProduct(id) {
  const product = await Product.findById(id);
  if (!product) throw new AppError(404, 'Product not found');
  return product;
}

export async function createProduct({ openingStock = 0, ...data }) {
  const product = await Product.create({ ...data, quantity: openingStock });

  if (openingStock > 0) {
    try {
      await StockMovement.create({
        product: product._id,
        type: 'IN',
        quantity: openingStock,
        change: openingStock,
        balanceAfter: openingStock,
        note: 'Opening stock',
      });
    } catch (err) {
      // Don't leave a product whose stock has no audit record.
      await product.deleteOne();
      throw err;
    }
  }

  return product;
}

export async function updateProduct(id, data) {
  const product = await getProduct(id);
  product.set(data);
  await product.save();
  return product;
}

export async function deleteProduct(id) {
  const product = await Product.findByIdAndDelete(id);
  if (!product) throw new AppError(404, 'Product not found');
  await StockMovement.deleteMany({ product: product._id });
}
