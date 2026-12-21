import { useEffect, useState } from 'react';
import { selectionEndsAtSecond } from '../entities/order';

export function useSelectionElapsed() {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const startedAt = performance.now();
    const interval = window.setInterval(() => {
      const elapsed = Math.floor((performance.now() - startedAt) / 1000);
      setElapsedSeconds(Math.min(elapsed, selectionEndsAtSecond));
      if (elapsed >= selectionEndsAtSecond) window.clearInterval(interval);
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  return elapsedSeconds;
}
