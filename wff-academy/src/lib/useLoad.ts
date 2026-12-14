import { useCallback, useEffect, useState } from 'react';
import { ApiError } from './api';

/** Carga de datos con estado de error y reintento. `key` identifica qué se está pidiendo. */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<{ key: string; data?: T; error?: ApiError }>({ key });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    load()
      .then((data) => active && setState({ key, data }))
      .catch((error: unknown) => active && setState({ key, error: error instanceof ApiError ? error : new ApiError('No se pudo cargar la información.', 0) }));
    return () => { active = false; };
    // `load` cambia en cada render; la clave decide cuándo volver a pedir.
  }, [key, attempt]);

  const retry = useCallback(() => { setState({ key }); setAttempt((n) => n + 1); }, [key]);
  const setData = useCallback((change: (current: T) => T) => {
    setState((current) => (current.data === undefined ? current : { ...current, data: change(current.data) }));
  }, []);
  const current = state.key === key ? state : { key };
  return { data: current.data, error: current.error, retry, setData };
}
