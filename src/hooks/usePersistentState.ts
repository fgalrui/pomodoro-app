import { useState, useEffect, Dispatch, SetStateAction } from 'react';

export function usePersistentState<T>(
  key: string,
  defaultValue: T | (() => T)
): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    const fallback = typeof defaultValue === 'function' ? (defaultValue as () => T)() : defaultValue;
    try {
      const storedValue = window.localStorage.getItem(key);
      return storedValue !== null ? (JSON.parse(storedValue) as T) : fallback;
    } catch {
      return fallback;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private mode errors
    }
  }, [key, state]);

  return [state, setState];
}
