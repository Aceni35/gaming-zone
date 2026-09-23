import { useEffect, useState } from 'react';
import { parseTerminals } from '../lib/stations';

const URL = import.meta.env.VITE_UPSTASH_REDIS_REST_URL;
const TOKEN = import.meta.env.VITE_UPSTASH_REDIS_REST_TOKEN;
const KEY = import.meta.env.VITE_REDIS_KEY || 'pancafe:terminals';

/**
 * Reads the terminals key from Upstash Redis every `intervalMs` and logs it to the console.
 * Returns the latest data, the floor stations parsed from it, when it was last received
 * (its `sentAt`, or the fetch time if it has none), whether the first read has finished
 * and whether the last read failed (the last known stations are kept).
 */
export function useRedisLogger(intervalMs = 60000) {
  const [data, setData] = useState(null);
  const [lastReceivedAt, setLastReceivedAt] = useState(null);
  const [checked, setChecked] = useState(false);
  const [stations, setStations] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!URL || !TOKEN) {
      console.warn('[redis] VITE_UPSTASH_REDIS_REST_URL / _TOKEN not set');
      setChecked(true);
      return undefined;
    }
    const controller = new AbortController();

    const read = async () => {
      try {
        const res = await fetch(URL, {
          method: 'POST',
          headers: { Authorization: `Bearer ${TOKEN}` },
          body: JSON.stringify(['GET', KEY]),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const { result } = await res.json();
        if (result == null) {
          console.log(`[redis] ${KEY} @ ${new Date().toLocaleTimeString()}: key not found (nothing written yet, or it expired)`);
          return;
        }
        let parsed = result;
        try { parsed = JSON.parse(result); } catch { /* not JSON, log raw */ }
        console.log(`[redis] ${KEY} @ ${new Date().toLocaleTimeString()}`, parsed);

        const sentAt = Date.parse(parsed?.sentAt);
        const receivedAt = Number.isNaN(sentAt) ? Date.now() : sentAt;
        setData(parsed);
        setStations(parseTerminals(parsed, receivedAt));
        setLastReceivedAt(receivedAt);
        setError(false);
      } catch (e) {
        if (e.name !== 'AbortError') {
          console.error('[redis] read failed', e);
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) setChecked(true);
      }
    };

    read();
    const id = setInterval(read, intervalMs);
    return () => {
      clearInterval(id);
      controller.abort();
    };
  }, [intervalMs]);

  return { data, stations, lastReceivedAt, checked, error };
}
