import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../api/http.js';
import { listMovements } from '../api/inventory.js';
import Alert from '../components/Alert.jsx';
import MovementTable from '../components/MovementTable.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import useUrlFilters from '../hooks/useUrlFilters.js';
import { MOVEMENT_TYPES } from '../utils/constants.js';

export default function MovementsPage() {
  const [filters, setFilters] = useUrlFilters({ type: '' });
  const { type, page } = filters;

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        setResult(await listMovements({ type, page, limit: 15 }, { signal }));
      } catch (err) {
        if (err.name !== 'CanceledError') setError(getErrorMessage(err));
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [type, page],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Stock history</h1>
          <p className="muted">Every change to stock, newest first.</p>
        </div>
        <select
          className="inline-select"
          aria-label="Filter by movement type"
          value={type}
          onChange={(event) => setFilters({ type: event.target.value })}
        >
          <option value="">All movement types</option>
          {Object.entries(MOVEMENT_TYPES).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <Alert onRetry={() => load()}>{error}</Alert>
      ) : loading && !result ? (
        <Spinner />
      ) : (
        <div className={loading ? 'card table-card is-loading' : 'card table-card'}>
          <MovementTable movements={result.data} showProduct />
        </div>
      )}

      {result && (
        <Pagination page={result.pagination.page} totalPages={result.pagination.totalPages} onChange={(next) => setFilters({ page: next })} />
      )}
    </div>
  );
}
