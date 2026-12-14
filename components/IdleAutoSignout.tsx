'use client';

import { useEffect, useRef } from 'react';
import { createClient } from '@/utils/supabase/client';

const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
const CHECK_INTERVAL_MS = 15 * 1000; // Check every 15 seconds
const ACTIVITY_THROTTLE_MS = 10 * 1000; // Throttle activity writes to every 10 seconds
const LAST_ACTIVITY_STORAGE_KEY = 'da_last_activity_at';

interface IdleAutoSignoutProps {
  isAuthenticated: boolean;
}

export default function IdleAutoSignout({ isAuthenticated }: IdleAutoSignoutProps) {
  const isSigningOutRef = useRef(false);
  const lastActivityRef = useRef<number>(Date.now());
  const lastWriteRef = useRef<number>(0);

  useEffect(() => {
    if (!isAuthenticated) {
      isSigningOutRef.current = false;
      try {
        localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
      } catch {}
      return;
    }

    const now = Date.now();
    lastActivityRef.current = now;
    lastWriteRef.current = now;
    try {
      localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(now));
    } catch {}

    const performIdleSignOut = async () => {
      if (isSigningOutRef.current) return;
      isSigningOutRef.current = true;

      try {
        const supabase = createClient();
        await supabase.auth.signOut();
      } catch {}

      document.cookie = 'da_admin_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0';
      try {
        localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
      } catch {}

      const msg = encodeURIComponent('You were automatically signed out after 30 minutes of inactivity.');
      window.location.href = `/login?message=${msg}`;
    };

    const recordActivity = () => {
      if (isSigningOutRef.current) return;
      const current = Date.now();
      lastActivityRef.current = current;

      if (current - lastWriteRef.current >= ACTIVITY_THROTTLE_MS) {
        lastWriteRef.current = current;
        try {
          localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(current));
        } catch {}
      }
    };

    const checkIdle = () => {
      if (isSigningOutRef.current) return;

      let latestActivity = lastActivityRef.current;
      try {
        const stored = localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
        if (stored) {
          const parsed = Number(stored);
          if (Number.isFinite(parsed) && parsed > latestActivity) {
            latestActivity = parsed;
            lastActivityRef.current = parsed;
          }
        }
      } catch {}

      if (Date.now() - latestActivity >= IDLE_TIMEOUT_MS) {
        performIdleSignOut();
      }
    };

    const activityEvents: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'pointerdown',
    ];

    activityEvents.forEach((evt) => {
      window.addEventListener(evt, recordActivity, { passive: true });
    });

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkIdle();
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === LAST_ACTIVITY_STORAGE_KEY && e.newValue) {
        const parsed = Number(e.newValue);
        if (Number.isFinite(parsed) && parsed > lastActivityRef.current) {
          lastActivityRef.current = parsed;
        }
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('storage', handleStorage);

    const intervalId = window.setInterval(checkIdle, CHECK_INTERVAL_MS);

    return () => {
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, recordActivity);
      });
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('storage', handleStorage);
      window.clearInterval(intervalId);
    };
  }, [isAuthenticated]);

  return null;
}
