import { connectDB, disconnectDB } from '../src/config/db.js';
import Product from '../src/models/Product.js';
import StockMovement from '../src/models/StockMovement.js';
import { createProduct } from '../src/services/productService.js';
import { recordMovement } from '../src/services/stockService.js';

// A small neighbourhood grocery & stationery store.
const products = [
  { name: 'Basmati Rice 5kg', sku: 'GRO-RICE-5', category: 'Groceries', unit: 'pack', costPrice: 520, sellingPrice: 640, reorderLevel: 10, supplier: 'Sharma Wholesale', openingStock: 40 },
  { name: 'Toor Dal 1kg', sku: 'GRO-DAL-1', category: 'Groceries', unit: 'pack', costPrice: 135, sellingPrice: 165, reorderLevel: 15, supplier: 'Sharma Wholesale', openingStock: 12 },
  { name: 'Sunflower Oil 1L', sku: 'GRO-OIL-1', category: 'Groceries', unit: 'pcs', costPrice: 128, sellingPrice: 150, reorderLevel: 12, supplier: 'Sharma Wholesale', openingStock: 30 },
  { name: 'Sugar 1kg', sku: 'GRO-SUG-1', category: 'Groceries', unit: 'pack', costPrice: 42, sellingPrice: 50, reorderLevel: 20, supplier: 'Sharma Wholesale', openingStock: 0 },
  { name: 'Masala Chai 250g', sku: 'BEV-CHAI-250', category: 'Beverages', unit: 'pack', costPrice: 110, sellingPrice: 145, reorderLevel: 8, supplier: 'Assam Tea Co.', openingStock: 25 },
  { name: 'Instant Coffee 100g', sku: 'BEV-COF-100', category: 'Beverages', unit: 'pcs', costPrice: 240, sellingPrice: 299, reorderLevel: 6, supplier: 'Nilgiri Traders', openingStock: 5 },
  { name: 'Mineral Water 1L (12 pack)', sku: 'BEV-WAT-12', category: 'Beverages', unit: 'box', costPrice: 150, sellingPrice: 216, reorderLevel: 5, supplier: 'AquaPure', openingStock: 18 },
  { name: 'Ruled Notebook A4', sku: 'STA-NB-A4', category: 'Stationery', unit: 'pcs', costPrice: 38, sellingPrice: 60, reorderLevel: 25, supplier: 'Classmate Distributors', openingStock: 120 },
  { name: 'Blue Ball Pen (10 pack)', sku: 'STA-PEN-10', category: 'Stationery', unit: 'pack', costPrice: 45, sellingPrice: 70, reorderLevel: 10, supplier: 'Classmate Distributors', openingStock: 9 },
  { name: 'Geometry Box', sku: 'STA-GEO-1', category: 'Stationery', unit: 'pcs', costPrice: 85, sellingPrice: 130, reorderLevel: 5, supplier: 'Classmate Distributors', openingStock: 14 },
  { name: 'Hand Wash 200ml', sku: 'HOM-HW-200', category: 'Household', unit: 'pcs', costPrice: 62, sellingPrice: 89, reorderLevel: 10, supplier: 'CleanHome Supplies', openingStock: 22 },
  { name: 'Detergent Powder 1kg', sku: 'HOM-DET-1', category: 'Household', unit: 'pack', costPrice: 98, sellingPrice: 125, reorderLevel: 10, supplier: 'CleanHome Supplies', openingStock: 3 },
];

const movements = [
  ['GRO-RICE-5', { type: 'OUT', quantity: 6, note: 'Counter sales' }],
  ['GRO-OIL-1', { type: 'OUT', quantity: 9, note: 'Counter sales' }],
  ['STA-NB-A4', { type: 'OUT', quantity: 45, note: 'Bulk order - St. Mary School', reference: 'INV-1042' }],
  ['GRO-DAL-1', { type: 'IN', quantity: 20, note: 'Weekly restock', reference: 'PO-2201' }],
  ['BEV-CHAI-250', { type: 'OUT', quantity: 4, note: 'Counter sales' }],
  ['HOM-HW-200', { type: 'ADJUST', quantity: 20, note: 'Monthly count - 2 damaged bottles' }],
  ['BEV-COF-100', { type: 'OUT', quantity: 2, note: 'Counter sales' }],
];

async function seed() {
  await connectDB();
  await Promise.all([Product.deleteMany({}), StockMovement.deleteMany({})]);

  const bySku = {};
  for (const product of products) {
    bySku[product.sku] = await createProduct(product);
  }
  for (const [sku, movement] of movements) {
    await recordMovement(bySku[sku]._id, movement);
  }

  console.log(`Seeded ${products.length} products and ${movements.length} stock movements.`);
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
