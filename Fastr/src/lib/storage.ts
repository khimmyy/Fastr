import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';

/**
 * useState that is loaded from and saved to AsyncStorage.
 * `hydrated` is false until the stored value (if any) has been read.
 */
export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [hydrated, setHydrated] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (cancelled || raw == null) return;
        try {
          // Merge onto defaults so newly added fields get a value.
          const parsed = JSON.parse(raw);
          setValue((prev) =>
            prev && typeof prev === 'object' && !Array.isArray(prev) ? { ...prev, ...parsed } : parsed,
          );
        } catch {
          // Ignore corrupt data and keep defaults.
        }
      })
      .finally(() => {
        if (cancelled) return;
        loaded.current = true;
        setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
  }, [key, value]);

  return [value, setValue, hydrated] as const;
}
