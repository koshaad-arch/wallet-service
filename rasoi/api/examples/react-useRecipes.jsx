import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_RECIPES_API || 'http://localhost:3000/api/v1';

export function useRecipes(filters) {
  const [state, setState] = useState({ data: [], meta: null, loading: true, error: null });
  const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== '' && v != null)).toString();
  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true }));
    fetch(`${API}/recipes?${qs}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((j) => (j.error ? Promise.reject(new Error(j.error.message)) : setState({ data: j.data, meta: j.meta, loading: false, error: null })))
      .catch((e) => e.name !== 'AbortError' && setState({ data: [], meta: null, loading: false, error: e.message }));
    return () => ctrl.abort();
  }, [qs]);
  return state;
}

// Usage:
// const { data, meta, loading } = useRecipes({ q: search, diet: 'vegan', course: 'Main Course', page });
