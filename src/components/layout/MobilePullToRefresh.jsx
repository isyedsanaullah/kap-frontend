import { useCallback, useEffect, useRef, useState } from 'react';
import { useHeaderConfig } from '../../context/headerContext';
import { useOffline } from '../../context/OfflineContext';

const THRESHOLD = 72;
const MAX_PULL = 132;
const DAMPING = 0.52;
const MIN_REFRESH_MS = 650;
const MAX_SYNC_WAIT_MS = 2200;

function isBlockedTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(
    target.closest(
      '[role="dialog"], .kglass, .knc-modal-backdrop, .kpad, input, textarea, select, [data-no-ptr="true"]'
    )
  );
}

function hasScrolledAncestor(el) {
  let node = el;
  while (node && node !== document.body && node !== document.documentElement) {
    if (node.scrollTop > 0) {
      const style = window.getComputedStyle(node);
      if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

function PeekingEmblem({ ratio, armed }) {
  // Smoothly peeks above the bottom seam of the blue pull stage as user pulls down
  const translateY = (1 - ratio) * 44;
  const rotate = armed ? 0 : (1 - ratio) * -28;
  const scale = armed ? 1.08 : 0.72 + ratio * 0.28;

  return (
    <div
      className="kptr-peek"
      data-armed={armed ? 'true' : 'false'}
      style={{
        transform: `translate(-50%, ${translateY.toFixed(1)}px) scale(${scale.toFixed(2)}) rotate(${rotate.toFixed(1)}deg)`,
        opacity: Math.min(1, ratio * 1.45),
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" width="38" height="38" fill="none">
        <circle cx="20" cy="20" r="17" fill="#ffffff" />
        <path
          d="M27.8 20a7.8 7.8 0 1 1-2.3-5.5M28 11.8v4.8h-4.8"
          stroke="#0B4D94"
          strokeWidth="2.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/**
 * Snapchat-style custom pull-to-refresh directly below the mobile Header:
 * 1. Pulling down at top reveals a branded KAP pull stage pushing page content down,
 *    with a peeking refresh emblem rising from the bottom seam.
 * 2. Releasing past threshold collapses the stage and displays a sleek luminous
 *    horizontal loading bar directly under the header while refreshing data in-app.
 * 3. Completion smoothly finishes the bar and fades it out.
 */
export default function MobilePullToRefresh() {
  const headerConfig = useHeaderConfig();
  const { isOnline, checkAndSyncNewData, fetchSyncEstimate } = useOffline();

  const [pullPx, setPullPx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'refreshing' | 'finishing'

  const headerConfigRef = useRef(headerConfig);
  const isOnlineRef = useRef(isOnline);
  const checkSyncRef = useRef(checkAndSyncNewData);
  const fetchEstRef = useRef(fetchSyncEstimate);
  const phaseRef = useRef(phase);
  const finishTimerRef = useRef(null);
  const idleTimerRef = useRef(null);

  const gestureRef = useRef({
    active: false,
    direction: null, // null | 'pull' | 'other'
    startX: 0,
    startY: 0,
    pullPx: 0,
    armedHaptic: false,
  });

  useEffect(() => {
    headerConfigRef.current = headerConfig;
  }, [headerConfig]);

  useEffect(() => {
    isOnlineRef.current = isOnline;
    checkSyncRef.current = checkAndSyncNewData;
    fetchEstRef.current = fetchSyncEstimate;
  }, [isOnline, checkAndSyncNewData, fetchSyncEstimate]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    return () => {
      if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    };
  }, []);

  const runRefresh = useCallback(async () => {
    if (phaseRef.current !== 'idle') return;
    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
    if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);

    phaseRef.current = 'refreshing';
    setPhase('refreshing');
    const startMs = Date.now();

    try {
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      window.dispatchEvent(new Event('kap-notifs-changed'));

      const tasks = [];
      if (typeof headerConfigRef.current?.onRefresh === 'function') {
        tasks.push(Promise.resolve(headerConfigRef.current.onRefresh()).catch(() => {}));
      }
      if (isOnlineRef.current) {
        tasks.push(
          Promise.resolve(checkSyncRef.current?.({ silent: true })).catch(() => {})
        );
        tasks.push(Promise.resolve(fetchEstRef.current?.()).catch(() => {}));
      }

      if (tasks.length) {
        await Promise.race([
          Promise.allSettled(tasks),
          new Promise((resolve) => setTimeout(resolve, MAX_SYNC_WAIT_MS)),
        ]);
      }
    } finally {
      const elapsed = Date.now() - startMs;
      const waitMs = Math.max(0, MIN_REFRESH_MS - elapsed);

      finishTimerRef.current = window.setTimeout(() => {
        phaseRef.current = 'finishing';
        setPhase('finishing');
        idleTimerRef.current = window.setTimeout(() => {
          phaseRef.current = 'idle';
          setPhase('idle');
        }, 280);
      }, waitMs);
    }
  }, []);

  useEffect(() => {
    const onTouchStart = (e) => {
      if (phaseRef.current !== 'idle') return;
      if (e.touches.length !== 1) return;
      if (window.scrollY > 1) return;
      if (isBlockedTarget(e.target)) return;
      if (hasScrolledAncestor(e.target)) return;

      const t = e.touches[0];
      gestureRef.current = {
        active: true,
        direction: null,
        startX: t.clientX,
        startY: t.clientY,
        pullPx: 0,
        armedHaptic: false,
      };
    };

    const onTouchMove = (e) => {
      const g = gestureRef.current;
      if (!g.active || e.touches.length !== 1) return;

      const t = e.touches[0];
      const dx = t.clientX - g.startX;
      const dy = t.clientY - g.startY;

      if (g.direction === null) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dx) > Math.abs(dy) || dy <= 0 || window.scrollY > 1) {
          g.direction = 'other';
          g.active = false;
          return;
        }
        g.direction = 'pull';
        setDragging(true);
      }

      if (g.direction !== 'pull') return;

      if (dy <= 0) {
        g.pullPx = 0;
        g.armedHaptic = false;
        setPullPx(0);
        return;
      }

      if (e.cancelable) e.preventDefault();

      const raw = dy * DAMPING;
      const nextPull =
        raw <= THRESHOLD
          ? raw
          : Math.min(MAX_PULL, THRESHOLD + (raw - THRESHOLD) * 0.45);

      g.pullPx = nextPull;
      setPullPx(nextPull);

      if (nextPull >= THRESHOLD && !g.armedHaptic) {
        g.armedHaptic = true;
        if (typeof navigator !== 'undefined') navigator.vibrate?.(10);
      } else if (nextPull < THRESHOLD) {
        g.armedHaptic = false;
      }
    };

    const finishGesture = () => {
      const g = gestureRef.current;
      if (!g.active && g.direction !== 'pull') return;
      const shouldRefresh = g.direction === 'pull' && g.pullPx >= THRESHOLD;
      gestureRef.current = {
        active: false,
        direction: null,
        startX: 0,
        startY: 0,
        pullPx: 0,
        armedHaptic: false,
      };
      setDragging(false);
      setPullPx(0);
      if (shouldRefresh) {
        runRefresh();
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', finishGesture, { passive: true });
    window.addEventListener('touchcancel', finishGesture, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', finishGesture);
      window.removeEventListener('touchcancel', finishGesture);
    };
  }, [runRefresh]);

  const ratio = Math.min(1, pullPx / THRESHOLD);
  const armed = pullPx >= THRESHOLD;
  const showBar = phase === 'refreshing' || phase === 'finishing';

  return (
    <div className="kptr-root md:hidden" aria-hidden="true">
      {/* Branded pull stage directly beneath the Header */}
      <div
        className={`kptr-stage ${dragging ? '' : 'is-spring'}`}
        style={{ height: `${Math.max(0, pullPx).toFixed(1)}px` }}
      >
        <div className="kptr-glow" />
        <PeekingEmblem ratio={ratio} armed={armed} />
      </div>

      {/* Sleek horizontal loading bar right along the bottom seam of the Header */}
      <div className={`kptr-bar-wrap ${showBar ? 'is-visible' : ''}`}>
        <div
          className={`kptr-bar ${
            phase === 'refreshing'
              ? 'is-indeterminate'
              : phase === 'finishing'
                ? 'is-done'
                : ''
          }`}
        />
      </div>
    </div>
  );
}
