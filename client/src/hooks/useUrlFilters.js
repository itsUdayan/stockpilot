import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Reads list filters from the URL query string so they survive refreshes, can be
 * shared as links, and work with the back button. Changing any filter other than
 * `page` resets pagination to the first page.
 */
export default function useUrlFilters(defaults) {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => [key, searchParams.get(key) ?? fallback]),
  );
  filters.page = Number(searchParams.get('page')) || 1;

  const setFilters = useCallback(
    (changes) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, String(value));
            else next.delete(key);
          }
          if (!('page' in changes)) next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  return [filters, setFilters];
}
