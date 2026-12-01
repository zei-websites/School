import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';

// const { data, loading, error, reload } = useApi('/students', { q: 'abc' })
export function useApi(path, params, { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null });
  const counter = useRef(0);
  const key = JSON.stringify([path, params, enabled]);

  const load = useCallback(async () => {
    const id = ++counter.current;
    if (!enabled || !path) return setState((s) => ({ ...s, loading: false }));
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await api(path, { params });
      if (id === counter.current) setState({ data, loading: false, error: null });
    } catch (e) {
      if (id === counter.current) setState({ data: null, loading: false, error: e.message });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}
