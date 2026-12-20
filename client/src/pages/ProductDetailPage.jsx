import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getErrorMessage, getFieldErrors } from '../api/http.js';
import { deleteProduct, listProductMovements, recordMovement } from '../api/inventory.js';
import Alert from '../components/Alert.jsx';
import MovementForm from '../components/MovementForm.jsx';
import MovementTable from '../components/MovementTable.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import StockBadge from '../components/StockBadge.jsx';
import useProduct from '../hooks/useProduct.js';
import { formatCurrency, formatNumber, marginPercent } from '../utils/format.js';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { product, setProduct, error, notFound, reload } = useProduct(id);

  const [history, setHistory] = useState(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyError, setHistoryError] = useState('');
  const [movementError, setMovementError] = useState('');
  const [movementFieldErrors, setMovementFieldErrors] = useState({});
  const [success, setSuccess] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const loadHistory = useCallback(async () => {
    setHistoryError('');
    try {
      setHistory(await listProductMovements(id, { page: historyPage, limit: 10 }));
    } catch (err) {
      setHistoryError(getErrorMessage(err));
    }
  }, [id, historyPage]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  if (notFound) {
    return (
      <div className="empty-state card">
        <h2>Product not found</h2>
        <p className="muted">It may have been deleted.</p>
        <Link to="/products" className="btn btn-primary">
          Back to products
        </Link>
      </div>
    );
  }
  if (error) return <Alert onRetry={reload}>{error}</Alert>;
  if (!product) return <Spinner />;

  const handleMovement = async (values) => {
    setMovementError('');
    setMovementFieldErrors({});
    setSuccess('');
    try {
      const { product: updated, movement } = await recordMovement(id, values);
      setProduct(updated);
      setSuccess(`Stock updated: ${movement.change >= 0 ? '+' : ''}${movement.change} → ${updated.quantity} ${updated.unit}`);
      if (historyPage === 1) loadHistory();
      else setHistoryPage(1);
      return true;
    } catch (err) {
      setMovementError(getErrorMessage(err));
      setMovementFieldErrors(getFieldErrors(err));
      // Another user may have changed the stock; show the latest quantity.
      if (err.response?.status === 409) reload();
      return false;
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Delete "${product.name}" and its entire stock history? This cannot be undone.`,
    );
    if (!confirmed) return;
    try {
      await deleteProduct(id);
      navigate('/products', { replace: true });
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    }
  };

  return (
    <div className="stack-lg">
      <Link to="/products" className="back-link">
        ← All products
      </Link>

      <div className="page-header">
        <div>
          <h1>{product.name}</h1>
          <p className="muted">
            <span className="mono">{product.sku}</span> · {product.category}
            {product.supplier && ` · Supplier: ${product.supplier}`}
          </p>
        </div>
        <div className="row-actions">
          <Link to={`/products/${id}/edit`} className="btn btn-ghost">
            Edit details
          </Link>
          <button type="button" className="btn btn-danger-ghost" onClick={handleDelete}>
            Delete
          </button>
        </div>
      </div>

      <Alert>{deleteError}</Alert>

      <div className="stat-grid">
        <div className="card stat-card">
          <span className="muted">In stock</span>
          <strong>
            {formatNumber(product.quantity)} <small className="muted">{product.unit}</small>
          </strong>
          <StockBadge status={product.stockStatus} />
        </div>
        <div className="card stat-card">
          <span className="muted">Reorder level</span>
          <strong>{formatNumber(product.reorderLevel)}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Cost / selling price</span>
          <strong className="price-pair">
            {formatCurrency(product.costPrice)} <small className="muted">/ {formatCurrency(product.sellingPrice)}</small>
          </strong>
          <small className="muted">{marginPercent(product.costPrice, product.sellingPrice)}% margin</small>
        </div>
        <div className="card stat-card">
          <span className="muted">Stock value</span>
          <strong>{formatCurrency(product.quantity * product.costPrice)}</strong>
        </div>
      </div>

      <div className="detail-grid">
        <section className="card">
          <h2>Record stock movement</h2>
          <div className="stack">
            <Alert variant="success">{success}</Alert>
            <Alert>{movementError}</Alert>
            <MovementForm product={product} onSubmit={handleMovement} serverErrors={movementFieldErrors} />
          </div>
        </section>

        <section className="card table-card">
          <div className="section-header padded">
            <h2>Stock history</h2>
          </div>
          {historyError ? (
            <div className="padded">
              <Alert onRetry={loadHistory}>{historyError}</Alert>
            </div>
          ) : !history ? (
            <Spinner />
          ) : (
            <>
              <MovementTable movements={history.data} />
              <div className="padded">
                <Pagination page={history.pagination.page} totalPages={history.pagination.totalPages} onChange={setHistoryPage} />
              </div>
            </>
          )}
        </section>
      </div>

      {product.description && (
        <section className="card">
          <h2>Description</h2>
          <p className="notes">{product.description}</p>
        </section>
      )}
    </div>
  );
}
