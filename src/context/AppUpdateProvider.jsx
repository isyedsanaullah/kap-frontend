/* global __APP_VERSION__, __APP_BUILD_ID__, __APP_COMMIT__ */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppUpdateContext } from './appUpdateContext';

const DISMISSED_KEY = 'kap_dismissed_update_id';
const AUTO_CHECK_INTERVAL_MS = 15 * 60 * 1000;
const MIN_AUTO_THROTTLE_MS = 30 * 1000;
const VISIBILITY_THROTTLE_MS = 60 * 1000;

const CURRENT_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
const CURRENT_BUILD_ID = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : '';
const CURRENT_COMMIT = typeof __APP_COMMIT__ !== 'undefined' ? __APP_COMMIT__ : 'dev';

function readDismissedId() {
  try {
    return sessionStorage.getItem(DISMISSED_KEY) || '';
  } catch {
    return '';
  }
}

export default function AppUpdateProvider({ children }) {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [checking, setChecking] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [latestVersion, setLatestVersion] = useState(null);
  const [latestBuildId, setLatestBuildId] = useState(null);
  const [alertDismissed, setAlertDismissed] = useState(false);

  const checkingRef = useRef(false);
  const lastCheckAtRef = useRef(0);
  const updateAvailableRef = useRef(false);
  const latestBuildIdRef = useRef(null);
  const latestVersionRef = useRef(null);

  useEffect(() => {
    updateAvailableRef.current = updateAvailable;
  }, [updateAvailable]);

  useEffect(() => {
    latestBuildIdRef.current = latestBuildId;
  }, [latestBuildId]);

  useEffect(() => {
    latestVersionRef.current = latestVersion;
  }, [latestVersion]);

  const markUpdateFound = useCallback((nextVersion = null, nextBuildId = null) => {
    const resolvedBuildId = nextBuildId || latestBuildIdRef.current || 'sw-waiting';
    if (nextVersion) setLatestVersion(nextVersion);
    setLatestBuildId(resolvedBuildId);
    setUpdateAvailable(true);
    const dismissed = readDismissedId();
    setAlertDismissed(Boolean(dismissed && dismissed === resolvedBuildId));
  }, []);

  const checkForUpdate = useCallback(
    async ({ manual = false, minThrottleMs = MIN_AUTO_THROTTLE_MS } = {}) => {
      if (!navigator.onLine) {
        return {
          online: false,
          updateAvailable: updateAvailableRef.current,
          latestVersion: latestVersionRef.current,
        };
      }
      if (checkingRef.current) {
        return {
          online: true,
          busy: true,
          updateAvailable: updateAvailableRef.current,
          latestVersion: latestVersionRef.current,
        };
      }
      const now = Date.now();
      if (!manual && now - lastCheckAtRef.current < minThrottleMs) {
        return {
          online: true,
          throttled: true,
          updateAvailable: updateAvailableRef.current,
          latestVersion: latestVersionRef.current,
        };
      }

      checkingRef.current = true;
      lastCheckAtRef.current = now;
      setChecking(true);
      const startMs = Date.now();

      let found = updateAvailableRef.current;
      let nextVersion = latestVersionRef.current;
      let nextBuildId = latestBuildIdRef.current;

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration().catch(() => null);
          if (reg) {
            if (reg.waiting) found = true;
            await reg.update().catch(() => {});
            if (reg.waiting) found = true;
          }
        }

        const res = await fetch(`/app-version.json?_t=${Date.now()}`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        }).catch(() => null);

        if (res && res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.buildId && CURRENT_BUILD_ID && data.buildId !== CURRENT_BUILD_ID) {
            found = true;
            nextVersion = data.version || nextVersion;
            nextBuildId = data.buildId;
          }
        }

        if (found) {
          markUpdateFound(nextVersion, nextBuildId);
        }

        return {
          online: true,
          updateAvailable: found,
          latestVersion: nextVersion,
        };
      } finally {
        if (manual) {
          const elapsed = Date.now() - startMs;
          if (elapsed < 400) {
            await new Promise((resolve) => setTimeout(resolve, 400 - elapsed));
          }
        }
        checkingRef.current = false;
        setChecking(false);
      }
    },
    [markUpdateFound]
  );

  const applyUpdate = useCallback(async () => {
    if (updating) return;
    setUpdating(true);

    let reloaded = false;
    const reloadOnce = () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    };

    try {
      if (typeof caches !== 'undefined') {
        await caches.delete('kap-api-v1').catch(() => {});
      }

      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration().catch(() => null);
        if (reg && !reg.waiting) {
          await reg.update().catch(() => {});
        }
        if (reg?.waiting) {
          navigator.serviceWorker.addEventListener('controllerchange', reloadOnce, { once: true });
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      }
    } catch {
      // Fallback reload below will still apply the new build
    } finally {
      window.setTimeout(reloadOnce, 900);
    }
  }, [updating]);

  const dismissAlert = useCallback(() => {
    const key = latestBuildIdRef.current || 'sw-waiting';
    try {
      sessionStorage.setItem(DISMISSED_KEY, key);
    } catch {
      // ignore storage errors
    }
    setAlertDismissed(true);
  }, []);

  useEffect(() => {
    let active = true;
    let regRef = null;
    let installingRef = null;

    const handleInstallingState = () => {
      if (!active || !installingRef) return;
      if (installingRef.state === 'installed' && navigator.serviceWorker.controller) {
        markUpdateFound();
      }
    };

    const handleUpdateFound = () => {
      if (!active || !regRef?.installing) return;
      if (installingRef) {
        installingRef.removeEventListener('statechange', handleInstallingState);
      }
      installingRef = regRef.installing;
      installingRef.addEventListener('statechange', handleInstallingState);
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          if (!active || !reg) return;
          regRef = reg;
          if (reg.waiting && navigator.serviceWorker.controller) {
            markUpdateFound();
          }
          reg.addEventListener('updatefound', handleUpdateFound);
        })
        .catch(() => {});
    }

    const initialTimer = window.setTimeout(() => {
      if (active) checkForUpdate({ manual: false, minThrottleMs: 0 });
    }, 1500);

    const onOnline = () => {
      checkForUpdate({ manual: false, minThrottleMs: MIN_AUTO_THROTTLE_MS });
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate({ manual: false, minThrottleMs: VISIBILITY_THROTTLE_MS });
      }
    };

    const onMobileRefresh = () => {
      checkForUpdate({ manual: false, minThrottleMs: MIN_AUTO_THROTTLE_MS });
    };

    const intervalId = window.setInterval(() => {
      checkForUpdate({ manual: false, minThrottleMs: MIN_AUTO_THROTTLE_MS });
    }, AUTO_CHECK_INTERVAL_MS);

    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('kap-mobile-refresh', onMobileRefresh);

    return () => {
      active = false;
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('kap-mobile-refresh', onMobileRefresh);
      if (regRef) regRef.removeEventListener('updatefound', handleUpdateFound);
      if (installingRef) installingRef.removeEventListener('statechange', handleInstallingState);
    };
  }, [checkForUpdate, markUpdateFound]);

  return (
    <AppUpdateContext.Provider
      value={{
        updateAvailable,
        checking,
        updating,
        currentVersion: CURRENT_VERSION,
        currentBuildId: CURRENT_BUILD_ID,
        currentCommit: CURRENT_COMMIT,
        latestVersion,
        latestBuildId,
        alertDismissed,
        checkForUpdate,
        applyUpdate,
        dismissAlert,
      }}
    >
      {children}
    </AppUpdateContext.Provider>
  );
}
