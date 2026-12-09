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
      {mode === 'offline' && <path d="M3.5 3.5 20.5 20.5" />}
    </svg>
  );
}

/**
 * SyncStatusPill — Online / Syncing / Synced ✓ indicator via usePWASync
 * - Desktop: Unchanged badge behavior
 * - Phone (< 768px): Cloud with animated circular arrows + "Syncing...", cloud check (Synced), or cloud slash (Offline)
 */
export function SyncStatusPill({
  isOnline,
  isSyncing,
  lastSyncedAt,
  pendingCount = 0,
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
    if (!isOnline) {
      return (
        <div
          aria-label="Offline"
          title="Offline"
          className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-full bg-[#DC2626]/10 border border-[#DC2626]/25 text-[#B91C1C] dark:text-[#F87171] text-caption font-semibold"
        >
          <PhoneCloudSyncIcon mode="offline" />
          {pendingCount > 0 && (
            <span className="px-1.5 py-0.25 rounded-full bg-[#DC2626] text-white text-[10px] font-bold leading-tight tabular-nums">
              {pendingCount}
            </span>
          )}
        </div>
      );
    }

    if (isSyncing) {
      return (
        <div
          aria-label="Syncing"
          className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-full bg-[#F97316]/12 border border-[#F97316]/25 text-[#B45309] dark:text-[#FB923C] text-[11px] font-semibold"
        >
          <PhoneCloudSyncIcon mode="syncing" />
          <span>Syncing...</span>
        </div>
      );
    }

    return (
      <div
        aria-label="Synced"
        title="Synced"
        className="inline-flex items-center justify-center h-9 px-2.5 rounded-full bg-[#289A48]/12 border border-[#289A48]/25 text-[#1E7B3A] dark:text-[#3DBE63]"
      >
        <PhoneCloudSyncIcon mode="synced" />
      </div>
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
    return (
      <div className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[#F97316]/12 border border-[#F97316]/25 text-[#B45309] dark:text-[#FB923C] text-caption font-semibold">
        <span className="size-3 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
        <span className="hidden sm:inline">Syncing…</span>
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
