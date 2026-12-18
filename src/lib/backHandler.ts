import { useEffect, useRef } from 'react';

type BackCallback = () => boolean | void;

interface BackEntry {
  id: number;
  handler: BackCallback;
}

let nextEntryId = 1;
const backStack: BackEntry[] = [];

/**
 * Dispatches a hardware Back / Escape event to the topmost registered handler.
 * Returns true if a handler consumed the event, false otherwise.
 */
export function dispatchBackHandler(): boolean {
  for (let i = backStack.length - 1; i >= 0; i--) {
    const entry = backStack[i];
    const result = entry.handler();
    if (result !== false) {
      return true;
    }
  }
  return false;
}

/**
 * Registers a LIFO hardware Back / Escape handler while `active` is true.
 * Nested modals and sub-screens automatically take precedence over parent screens.
 */
export function useBackHandler(active: boolean, onBack: BackCallback): void {
  const callbackRef = useRef<BackCallback>(onBack);
  callbackRef.current = onBack;

  useEffect(() => {
    if (!active) return;
    const id = nextEntryId++;
    backStack.push({
      id,
      handler: () => callbackRef.current(),
    });
    return () => {
      const idx = backStack.findIndex((entry) => entry.id === id);
      if (idx >= 0) {
        backStack.splice(idx, 1);
      }
    };
  }, [active]);
}
