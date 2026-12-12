import { useCallback, useEffect, useRef, useState } from 'react';

// Loads data from the backend. If the call fails, `data` is the supplied fallback and `isDemo` is true.
// The fallback is never reported as a successful API call: `error` carries the reason.
export function useApi(fetcher, fallback, deps = []) {
  const [state, setState] = useState({ remote: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    fetcherRef.current()
      .then((remote) => alive && setState({ remote, loading: false, error: null }))
      .catch((err) => alive && setState({ remote: null, loading: false, error: err.message || 'Request failed' }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return {
    data: state.remote ?? fallback,
    loading: state.loading && state.remote === null,
    error: state.error,
    isDemo: state.remote === null,
    seeded: state.remote?.data_source === 'seed',
    reload,
  };
}
