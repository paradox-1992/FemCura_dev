import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Coordinates a smooth CSS exit animation before calling the parent's `onClose`.
 */
export function useSmoothClose(onClose: () => void, durationMs = 195) {
  const [isClosing, setIsClosing] = useState(false);
  const timerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerClose = useCallback(() => {
    if (timerRef.current !== null) return;
    setIsClosing(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onCloseRef.current();
    }, durationMs);
  }, [durationMs]);

  return { isClosing, triggerClose };
}
