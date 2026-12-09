import { useEffect, useState } from 'react';
import { WifiDisconnected01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * SyncStatusPill — Online / Syncing / Synced ✓ indicator via usePWASync
 */
export function SyncStatusPill({ isOnline, isSyncing, lastSyncedAt, pendingCount = 0 }) {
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
