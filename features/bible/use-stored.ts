"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * A value remembered in this browser (localStorage), safe for server
 * rendering: the server and first paint see `null`, then the saved value.
 * Every component using the same key updates together.
 */
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = () => listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function useStored(key: string): [string | null, (value: string) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  const set = useCallback(
    (next: string) => {
      try {
        localStorage.setItem(key, next);
      } catch {
        /* private mode: just don't remember */
      }
      listeners.forEach((l) => l());
    },
    [key],
  );
  return [value, set];
}
