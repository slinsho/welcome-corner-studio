import { useEffect, useState, useCallback } from 'react';

const KEY = 'lmusic:unified-search';
const EVENT = 'lmusic:unified-search-change';

/**
 * Tiny cross-page search store. Pages that show searchable content
 * (Home/Trending, Charts, ActivityFeed) all bind to the same query so
 * typing once filters everywhere consistently.
 */
export function useUnifiedSearch() {
  const [query, setQueryState] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem(KEY) || '';
  });

  useEffect(() => {
    const onChange = (e: Event) => {
      const v = (e as CustomEvent<string>).detail ?? '';
      setQueryState(v);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setQueryState(e.newValue || '');
    };
    window.addEventListener(EVENT, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setQuery = useCallback((next: string) => {
    setQueryState(next);
    try { window.localStorage.setItem(KEY, next); } catch {}
    window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
  }, []);

  return { query, setQuery };
}
