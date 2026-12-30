import { useEffect, useState } from 'react';
import { WifiDisconnected01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

function PhoneCloudSyncIcon({ mode }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6.5 18h11a4 4 0 0 0 .88-7.9A5.5 5.5 0 0 0 7.7 7.6 4.5 4.5 0 0 0 6.5 18Z" />
      {mode === 'syncing' && (
        <g className="kap-cloud-spin">
          <path d="M9.6 13.5a2.4 2.4 0 0 1 4.1-1.7" />
          <path d="M14.1 10.6v1.4h-1.4" />
          <path d="M14.4 13.5a2.4 2.4 0 0 1-4.1 1.7" />
          <path d="M9.9 16.4V15h1.4" />
        </g>
      )}
      {mode === 'synced' && <path d="m9.6 13.4 1.6 1.6 3.3-3.5" />}
      {mode === 'pending' && (
        <>
          <path d="M12 15.8V11m0 0-2 2m2-2 2 2" />
        </>
      )}
      {mode === 'offline' && <path d="M3.5 3.5 20.5 20.5" />}
    </svg>
  );
}

function BigCheckTickIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="kap-tick-pop"
    >
      <path d="M4.5 12.5 9.5 17.5 19.5 6.5" pathLength="1" className="kap-tick-draw" />
    </svg>
  );
}

/**
 * SyncStatusPill — Online / Syncing / Synced ✓ indicator
 * - Desktop: Unchanged badge behavior
 * - Phone (< 768px): Clickable cloud SVG; shows a pulsing dot when device drafts need sync.
 */
export function SyncStatusPill({
  isOnline,
  isSyncing,
  isChecking = false,
  showBigTick = false,
  lastSyncedAt,
  pendingCount = 0,
  needsSync = false,
  draftCount = 0,
  syncPercent = null,
  onSyncClick = null,
  isMobile = false,
}) {
  const [showSynced, setShowSynced] = useState(false);

  useEffect(() => {
    if (!lastSyncedAt) return undefined;
    const tShow = setTimeout(() => setShowSynced(true), 0);
    const tHide = setTimeout(() => setShowSynced(false), 3000);
    return () => {
      clearTimeout(tShow);
      clearTimeout(tHide);
    };
  }, [lastSyncedAt]);
  if (isMobile) {
    const showDot = !isSyncing && (needsSync || draftCount > 0 || pendingCount > 0);
    const countLabel = draftCount || pendingCount;

    if (!isOnline) {
      return (
        <button
          type="button"
          onClick={() => {
            navigator.vibrate?.(6);
            onSyncClick?.();
          }}
          aria-label="Offline"
          title="Offline"
          className="relative inline-flex items-center gap-1.5 h-9 px-2.5 rounded-full ksync-glass ksync-glass--offline text-[#B91C1C] dark:text-[#F87171] text-caption font-semibold cursor-pointer"
        >
          <PhoneCloudSyncIcon mode="offline" />
          {countLabel > 0 && (
            <span className="px-1.5 py-0.25 rounded-full bg-[#DC2626] text-white text-[10px] font-bold leading-tight tabular-nums">
              {countLabel}
            </span>
          )}
          {showDot && <span className="ksync-dot" aria-hidden="true" />}
        </button>
      );
    }

    if (isChecking) {
      return (
        <button
          type="button"
          disabled
          aria-label="Checking for updates"
          className="relative inline-flex items-center justify-center h-9 px-2.5 rounded-full ksync-glass ksync-glass--synced text-[#1E7B3A] dark:text-[#3DBE63]"
        >
          <PhoneCloudSyncIcon mode="syncing" />
        </button>
      );
    }

    if (showBigTick) {
      return (
        <button
          type="button"
          onClick={() => {
            navigator.vibrate?.(6);
            onSyncClick?.();
          }}
          aria-label="All synced"
          title="All synced"
          className="relative inline-flex items-center justify-center h-9 px-2.5 rounded-full ksync-glass ksync-glass--synced text-[#1E7B3A] dark:text-[#3DBE63] cursor-pointer"
        >
          <BigCheckTickIcon />
        </button>
      );
    }

    if (isSyncing) {
      const hasPct = typeof syncPercent === 'number' && Number.isFinite(syncPercent);
      const label = hasPct ? `${syncPercent}%` : 'Syncing...';
      return (
        <button
          type="button"
          disabled
          aria-label={hasPct ? `Syncing ${syncPercent}%` : 'Syncing'}
          className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-full ksync-glass ksync-glass--syncing text-[#B45309] dark:text-[#FB923C] text-[11px] font-bold tabular-nums"
        >
          <PhoneCloudSyncIcon mode="syncing" />
          <span>{label}</span>
        </button>
      );
    }

    if (showDot) {
      return (
        <button
          type="button"
          onClick={() => {
            navigator.vibrate?.(8);
            onSyncClick?.();
          }}
          aria-label="Sync pending drafts"
          title="Tap to sync pending drafts"
          className="relative inline-flex items-center gap-1.5 h-9 px-2.5 rounded-full ksync-glass ksync-glass--syncing text-[#B45309] dark:text-[#FB923C] text-[11px] font-bold cursor-pointer"
        >
          <PhoneCloudSyncIcon mode="pending" />
          {countLabel > 0 && <span className="tabular-nums">{countLabel}</span>}
          <span className="ksync-dot" aria-hidden="true" />
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => {
          navigator.vibrate?.(6);
          onSyncClick?.();
        }}
        aria-label="Synced"
        title="Synced"
        className="relative inline-flex items-center justify-center h-9 px-2.5 rounded-full ksync-glass ksync-glass--synced text-[#1E7B3A] dark:text-[#3DBE63] cursor-pointer"
      >
        <PhoneCloudSyncIcon mode="synced" />
      </button>
    );
  }

  if (!isOnline) {
    return (
      <div className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[#DC2626]/10 border border-[#DC2626]/25 text-[#B91C1C] dark:text-[#F87171] text-caption font-semibold">
        <HugeIcon icon={WifiDisconnected01Icon} size={15} tone="inherit" />
        <span className="hidden sm:inline">Offline</span>
        {pendingCount > 0 && (
          <span className="px-1.5 py-0.25 rounded-full bg-[#DC2626] text-white text-[10px] font-bold leading-tight tabular-nums">
            {pendingCount}
          </span>
        )}
      </div>
    );
  }

  if (isSyncing) {
    const hasPct = typeof syncPercent === 'number' && Number.isFinite(syncPercent);
    return (
      <div className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[#F97316]/12 border border-[#F97316]/25 text-[#B45309] dark:text-[#FB923C] text-caption font-semibold tabular-nums">
        <span className="size-3 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
        {hasPct ? (
          <span>Syncing {syncPercent}%</span>
        ) : (
          <span className="hidden sm:inline">Syncing…</span>
        )}
      </div>
    );
  }

  if (showSynced) {
    return (
      <div className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[#289A48]/12 border border-[#289A48]/25 text-[#1E7B3A] dark:text-[#3DBE63] text-caption font-semibold">
        <span className="size-2 rounded-full bg-current" />
        <span className="hidden sm:inline">Synced ✓</span>
      </div>
    );
  }

  return null;
}

export default SyncStatusPill;
