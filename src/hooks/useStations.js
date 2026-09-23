import { useCallback, useEffect, useRef, useState } from 'react';
import { mockStations, normalizeStations } from '../lib/stations';

/**
 * Loads station data with a GET request immediately, then every `pollSeconds`.
 * Falls back to mock data when no `apiUrl` is set. On failure the last known
 * stations are kept and `error` is set.
 */
export function useStations(apiUrl, pollSeconds = 60) {
  const [stations, setStations] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [error, setError] = useState(false);
  const abortRef = useRef(null);

  const load = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      let next;
      if (apiUrl) {
        const res = await fetch(apiUrl, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        next = normalizeStations(await res.json());
      } else {
        next = mockStations();
      }
      setStations(next);
      setUpdatedAt(Date.now());
      setError(false);
    } catch (e) {
      if (e.name !== 'AbortError') setError(true);
    }
  }, [apiUrl]);

  useEffect(() => {
    load();
    const id = setInterval(load, pollSeconds * 1000);
    return () => {
      clearInterval(id);
      abortRef.current?.abort();
    };
  }, [load, pollSeconds]);

  return { stations, updatedAt, error, reload: load };
}
