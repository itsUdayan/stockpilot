import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../api/http.js';
import { listProducts } from '../api/inventory.js';
import Alert from '../components/Alert.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import StockBadge from '../components/StockBadge.jsx';
import useCategories from '../hooks/useCategories.js';
import useDebounce from '../hooks/useDebounce.js';
import useUrlFilters from '../hooks/useUrlFilters.js';
import { formatCurrency, formatNumber } from '../utils/format.js';

const PAGE_SIZE = 10;

export default function ProductsPage() {
  const [filters, setFilters] = useUrlFilters({ search: '', category: '', stock: '', sort: 'name' });
  const { search, category, stock, sort, page } = filters;
  const categories = useCategories();

  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebounce(searchInput.trim(), 350);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (debouncedSearch !== search) setFilters({ search: debouncedSearch });
  }, [debouncedSearch, search, setFilters]);

  const load = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        setResult(await listProducts({ search, category, stock, sort, page, limit: PAGE_SIZE }, { signal }));
      } catch (err) {
        if (err.name !== 'CanceledError') setError(getErrorMessage(err));
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [search, category, stock, sort, page],
  );

  useEffect(() => {
    // Abort the previous request so a slow response can't overwrite newer results.
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const hasFilters = Boolean(search || category || stock);

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Products</h1>
          <p className="muted">{result ? `${result.pagination.total} products` : ' '}</p>
        </div>
        <Link to="/products/new" className="btn btn-primary">
          + New product
        </Link>
      </div>

      <div className="card filters filters-4">
        <input
          type="search"
          placeholder="Search name, SKU or supplier…"
          aria-label="Search products"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <select aria-label="Filter by category" value={category} onChange={(event) => setFilters({ category: event.target.value })}>
          <option value="">All categories</option>
          {categories.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <select aria-label="Filter by stock level" value={stock} onChange={(event) => setFilters({ stock: event.target.value })}>
          <option value="">Any stock level</option>
          <option value="low">Needs reorder</option>
          <option value="out">Out of stock</option>
        </select>
        <select aria-label="Sort" value={sort} onChange={(event) => setFilters({ sort: event.target.value })}>
          <option value="name">Name A–Z</option>
          <option value="quantity">Lowest stock first</option>
          <option value="newest">Newest first</option>
          <option value="updated">Recently updated</option>
        </select>
      </div>

      {error ? (
        <Alert onRetry={() => load()}>{error}</Alert>
      ) : loading && !result ? (
        <Spinner />
      ) : result.data.length === 0 ? (
        <div className="empty-state card">
          <h2>{hasFilters ? 'No matching products' : 'No products yet'}</h2>
          <p className="muted">{hasFilters ? 'Try a different search or filter.' : 'Add your first product to get started.'}</p>
        </div>
      ) : (
        <div className={loading ? 'card table-card is-loading' : 'card table-card'}>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="num">In stock</th>
                  <th>Status</th>
                  <th className="num">Cost / Sell</th>
                  <th className="num">Stock value</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {result.data.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <Link to={`/products/${product._id}`} className="cell-title">
                        {product.name}
                      </Link>
                      <div className="muted mono">{product.sku}</div>
                    </td>
                    <td>{product.category}</td>
                    <td className="num">
                      {formatNumber(product.quantity)} <span className="muted">{product.unit}</span>
                    </td>
                    <td>
                      <StockBadge status={product.stockStatus} />
                    </td>
                    <td className="num nowrap">
                      {formatCurrency(product.costPrice)}
                      <div className="muted">{formatCurrency(product.sellingPrice)}</div>
                    </td>
                    <td className="num">{formatCurrency(product.quantity * product.costPrice)}</td>
                    <td className="row-actions">
                      <Link to={`/products/${product._id}`} className="btn btn-ghost btn-sm">
                        Stock
                      </Link>
                      <Link to={`/products/${product._id}/edit`} className="btn btn-ghost btn-sm">
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {result && (
        <Pagination page={result.pagination.page} totalPages={result.pagination.totalPages} onChange={(next) => setFilters({ page: next })} />
      )}
    </div>
  );
}
