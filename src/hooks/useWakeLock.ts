import { useEffect, useRef } from 'react';

export const isWakeLockSupported =
  typeof navigator !== 'undefined' && 'wakeLock' in navigator;

export function useWakeLock(active: boolean) {
  const sentinelRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    if (!isWakeLockSupported) return;

    let cancelled = false;

    const requestLock = async () => {
      if (!active || cancelled || document.visibilityState !== 'visible') return;
      try {
        if (!sentinelRef.current || sentinelRef.current.released) {
          sentinelRef.current = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Wake Lock may be rejected by battery saver or browser policy
      }
    };

    const releaseLock = async () => {
      if (sentinelRef.current && !sentinelRef.current.released) {
        try {
          await sentinelRef.current.release();
        } catch {
          // Ignore release errors
        }
      }
      sentinelRef.current = null;
    };

    if (active) {
      requestLock();
    } else {
      releaseLock();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && active) {
        requestLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      releaseLock();
    };
  }, [active]);
}
