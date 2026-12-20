import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../api/http.js';
import { getProduct } from '../api/inventory.js';

/** Loads a single product by id and exposes loading / error / notFound state. */
export default function useProduct(id) {
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    setError('');
    setNotFound(false);
    try {
      setProduct(await getProduct(id));
    } catch (err) {
      const status = err.response?.status;
      if (status === 404 || status === 400) setNotFound(true);
      else setError(getErrorMessage(err));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  return { product, setProduct, error, notFound, reload: load };
}
