import { useEffect, useState } from 'react';
import { listCategories } from '../api/inventory.js';

/** Existing categories, used for filter dropdowns and form suggestions. Failures are non-fatal. */
export default function useCategories() {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    listCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  return categories;
}
