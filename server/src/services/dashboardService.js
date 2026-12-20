import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';

const round2 = (value) => Math.round(value * 100) / 100;

export async function getSummary() {
  const [totalsResult, reorderList, categories, recentMovements] = await Promise.all([
    Product.aggregate([
      {
        $group: {
          _id: null,
          productCount: { $sum: 1 },
          totalUnits: { $sum: '$quantity' },
          stockValue: { $sum: { $multiply: ['$quantity', '$costPrice'] } },
          retailValue: { $sum: { $multiply: ['$quantity', '$sellingPrice'] } },
          outOfStock: { $sum: { $cond: [{ $eq: ['$quantity', 0] }, 1, 0] } },
          lowStock: {
            $sum: {
              $cond: [{ $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$reorderLevel'] }] }, 1, 0],
            },
          },
        },
      },
    ]),
    Product.find({ $expr: { $lte: ['$quantity', '$reorderLevel'] } })
      .sort({ quantity: 1, name: 1 })
      .limit(8),
    Product.aggregate([
      {
        $group: {
          _id: '$category',
          products: { $sum: 1 },
          units: { $sum: '$quantity' },
          value: { $sum: { $multiply: ['$quantity', '$costPrice'] } },
        },
      },
      { $sort: { value: -1 } },
    ]),
    StockMovement.find().sort({ createdAt: -1, _id: -1 }).limit(8).populate('product', 'name sku unit'),
  ]);

  const totals = totalsResult[0] ?? {
    productCount: 0,
    totalUnits: 0,
    stockValue: 0,
    retailValue: 0,
    outOfStock: 0,
    lowStock: 0,
  };

  return {
    totals: {
      productCount: totals.productCount,
      totalUnits: totals.totalUnits,
      stockValue: round2(totals.stockValue),
      retailValue: round2(totals.retailValue),
      potentialProfit: round2(totals.retailValue - totals.stockValue),
      lowStock: totals.lowStock,
      outOfStock: totals.outOfStock,
    },
    reorderList,
    categories: categories.map(({ _id, products, units, value }) => ({
      category: _id,
      products,
      units,
      value: round2(value),
    })),
    recentMovements,
  };
}
