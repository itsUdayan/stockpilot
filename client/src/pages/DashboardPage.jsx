import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../api/http.js';
import { getDashboard } from '../api/inventory.js';
import Alert from '../components/Alert.jsx';
import MovementTable from '../components/MovementTable.jsx';
import Spinner from '../components/Spinner.jsx';
import StockBadge from '../components/StockBadge.jsx';
import { formatCurrency, formatNumber } from '../utils/format.js';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await getDashboard());
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <Alert onRetry={load}>{error}</Alert>;
  if (!data) return <Spinner label="Loading dashboard…" />;

  const { totals, reorderList, categories, recentMovements } = data;

  if (totals.productCount === 0) {
    return (
      <div className="empty-state card">
        <h2>Your inventory is empty</h2>
        <p className="muted">Add your first product to start tracking stock levels and value.</p>
        <Link to="/products/new" className="btn btn-primary">
          Add a product
        </Link>
      </div>
    );
  }

  const maxCategoryValue = Math.max(...categories.map((c) => c.value), 1);

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Stock health and value at a glance.</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="card stat-card">
          <span className="muted">Stock value (at cost)</span>
          <strong>{formatCurrency(totals.stockValue)}</strong>
          <small className="muted">Retail value {formatCurrency(totals.retailValue)}</small>
        </div>
        <div className="card stat-card">
          <span className="muted">Potential profit</span>
          <strong>{formatCurrency(totals.potentialProfit)}</strong>
          <small className="muted">if all current stock sells</small>
        </div>
        <div className="card stat-card">
          <span className="muted">Products</span>
          <strong>{formatNumber(totals.productCount)}</strong>
          <small className="muted">{formatNumber(totals.totalUnits)} units in stock</small>
        </div>
        <Link to="/products?stock=low&sort=quantity" className="card stat-card stat-link">
          <span className="muted">Needs reorder</span>
          <strong className={totals.lowStock + totals.outOfStock > 0 ? 'text-warning' : undefined}>
            {totals.lowStock + totals.outOfStock}
          </strong>
          <small className="muted">
            {totals.lowStock} low · {totals.outOfStock} out of stock
          </small>
        </Link>
      </div>

      <div className="two-col">
        <section className="card">
          <div className="section-header">
            <h2>Reorder soon</h2>
            <Link to="/products?stock=low&sort=quantity">View all</Link>
          </div>
          {reorderList.length === 0 ? (
            <p className="muted">Everything is above its reorder level. 🎉</p>
          ) : (
            <ul className="list">
              {reorderList.map((product) => (
                <li key={product._id}>
                  <Link to={`/products/${product._id}`} className="list-row">
                    <div>
                      <strong>{product.name}</strong>
                      <div className="muted">
                        {formatNumber(product.quantity)} {product.unit} left · reorder at {product.reorderLevel}
                      </div>
                    </div>
                    <StockBadge status={product.stockStatus} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Value by category</h2>
          <ul className="bars">
            {categories.map((category) => (
              <li key={category.category}>
                <Link to={`/products?category=${encodeURIComponent(category.category)}`} className="bar-row">
                  <span className="bar-label">{category.category}</span>
                  <span className="bar-track">
                    <span className="bar-fill" style={{ width: `${(category.value / maxCategoryValue) * 100}%` }} />
                  </span>
                  <span className="bar-value">{formatCurrency(category.value)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card table-card">
        <div className="section-header padded">
          <h2>Recent stock movements</h2>
          <Link to="/movements">Full history</Link>
        </div>
        <MovementTable movements={recentMovements} showProduct />
      </section>
    </div>
  );
}
