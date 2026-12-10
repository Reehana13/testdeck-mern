import { useCallback, useEffect, useState } from 'react';

/**
 * Runs an async loader whenever deps change. `loading` is derived by comparing the
 * key of the last settled request with the current one, so no state is set synchronously
 * inside the effect and stale responses are ignored.
 */
export function useAsync(loader, deps) {
  const [version, setVersion] = useState(0);
  const key = JSON.stringify([...deps, version]);
  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let active = true;
    loader()
      .then((data) => active && setState({ key, data, error: null }))
      .catch((error) => active && setState({ key, data: null, error }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data: state.data, error: state.key === key ? state.error : null, loading: state.key !== key, reload };
}
