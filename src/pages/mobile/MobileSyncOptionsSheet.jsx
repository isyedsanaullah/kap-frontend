import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOffline } from '../../context/OfflineContext';
import { formatBytes } from '../../utils/formatBytes';
import { SpinnerIcon } from './ActionIcons';
import GlassSheet from './GlassSheet';
import { pop } from './pop';

const RANGE_OPTIONS = [
  { id: '1y', label: '1 Year' },
  { id: '2y', label: '2 Years' },
  { id: 'all', label: 'All Time' },
];

/**
 * Full-screen Phone Sync & Offline Data sheet opened from the Sync card on Home.
 */
export default function MobileSyncOptionsSheet({ onClose }) {
  const navigate = useNavigate();
  const {
    isOnline,
    downloadRange,
    setDownloadRange,
    availableRanges = ['1y', '2y', 'all'],
    isAllDownloaded = false,
    syncEstimate,
    estimateLoading,
    localStats,
    downloading,
    cacheSyncing,
    syncing,
    syncPercent,
    syncStageLabel,
    downloadProgress,
    lastSyncedAtFmt,
    pendingCount,
    failedCount,
    syncAll,
    downloadAll,
    checkAndSyncNewData,
    fetchSyncEstimate,
    refreshLocalStats,
  } = useOffline();

  useEffect(() => {
    refreshLocalStats?.();
    if (isOnline) {
      fetchSyncEstimate?.(downloadRange);
    }
  }, [isOnline, downloadRange, fetchSyncEstimate, refreshLocalStats]);

  const busy = syncing || downloading || cacheSyncing;
  const totalDrafts = pendingCount + failedCount;
  const localCounts = localStats?.counts || {};
  const estCounts = syncEstimate?.counts || {};
  const pendingNew = syncEstimate?.newCounts?.total || 0;
  const pct =
    typeof downloadProgress?.percent === 'number'
      ? downloadProgress.percent
      : typeof syncPercent === 'number'
        ? syncPercent
        : 0;

  const handleSyncNow = async () => {
    navigator.vibrate?.(8);
    if (!isOnline) {
      pop.error('Offline');
      return;
    }
    if (totalDrafts > 0) {
      const res = await syncAll();
      if (res?.okCount > 0 && res?.failCount === 0) {
        pop.added(`${res.okCount} synced`);
      } else if (res?.failCount > 0) {
        pop.error(`${res.failCount} failed`);
      }
      await refreshLocalStats?.();
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      return;
    }
    const res = await checkAndSyncNewData({ silent: false });
    await refreshLocalStats?.();
    window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
    pop.info(res?.synced ? 'Synced' : 'Up to date');
  };

  const handleDownload = async () => {
    navigator.vibrate?.(8);
    if (!isOnline) {
      pop.error('Offline');
      return;
    }
    const res = await downloadAll(downloadRange);
    if (res?.success) {
      await refreshLocalStats?.();
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      pop.downloaded('Offline data saved');
    } else if (res?.error) {
      pop.error(res.error);
    }
  };

  const countTiles = [
    { label: 'Products', value: localCounts.products ?? estCounts.products ?? 0 },
    { label: 'Customers', value: localCounts.customers ?? estCounts.customers ?? 0 },
    { label: 'Sales', value: localCounts.sales ?? estCounts.sales ?? 0 },
    { label: 'Payments', value: localCounts.payments ?? estCounts.payments ?? 0 },
  ];

  return (
    <GlassSheet title="Sync & Offline Data" manageHistory onClose={onClose}>
      <div className="space-y-4">
        {/* Synced Data Summary */}
        <section className="rounded-[20px] bg-b-surface2 border border-s-subtle p-4 space-y-3 shadow-widget">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-caption font-bold uppercase tracking-wider text-t-tertiary">
                Stored on this device
              </p>
              <p className="text-h4 font-extrabold text-t-primary tabular-nums mt-0.5">
                {formatBytes(localStats?.estimatedBytes || 0)}
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                !isOnline
                  ? 'bg-[#DC2626]/12 text-[#B91C1C] dark:text-[#F87171]'
                  : pendingNew > 0
                    ? 'bg-[#F97316]/12 text-[#B45309] dark:text-[#FB923C]'
                    : 'bg-[#0891b2]/12 text-[#0e7490] dark:text-[#67e8f9]'
              }`}
            >
              {!isOnline ? 'Offline' : pendingNew > 0 ? `${pendingNew} new` : 'Up to date'}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {countTiles.map((tile) => (
              <div
                key={tile.label}
                className="rounded-2xl bg-b-surface1 border border-s-subtle px-2 py-2.5 text-center"
              >
                <p className="text-[15px] font-extrabold text-t-primary tabular-nums leading-tight">
                  {Number(tile.value || 0).toLocaleString()}
                </p>
                <p className="text-[10px] font-semibold text-t-secondary mt-0.5 truncate">
                  {tile.label}
                </p>
              </div>
            ))}
          </div>

          <p className="text-[12px] font-medium text-t-secondary">
            {lastSyncedAtFmt ? `Last synced: ${lastSyncedAtFmt}` : 'Not synced on this device yet.'}
          </p>
        </section>

        {/* Pending Drafts shortcut */}
        {totalDrafts > 0 && (
          <button
            type="button"
            onClick={() => {
              onClose?.();
              navigate('/drafts');
            }}
            className="w-full rounded-[18px] bg-[#F97316]/10 border border-[#F97316]/30 px-4 py-3 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-transform cursor-pointer"
          >
            <div>
              <p className="text-[14px] font-extrabold text-[#B45309] dark:text-[#FB923C]">
                Pending Offline Drafts
              </p>
              <p className="text-[12px] font-semibold text-t-secondary">
                {pendingCount} pending{failedCount > 0 ? `, ${failedCount} failed` : ''} — tap to review
              </p>
            </div>
            <span className="text-[13px] font-bold text-[#B45309] dark:text-[#FB923C]">Open</span>
          </button>
        )}

        {/* History Range Options */}
        <section className="rounded-[20px] bg-b-surface2 border border-s-subtle p-4 space-y-3 shadow-widget">
          <div>
            <p className="text-[14px] font-extrabold text-t-primary">
              Sales &amp; Payment History Range
            </p>
            <p className="text-[12px] text-t-secondary mt-0.5">
              Products, customers &amp; profile photo always sync in full.
            </p>
          </div>

          {(() => {
            const visibleRanges = RANGE_OPTIONS.filter((opt) => availableRanges.includes(opt.id));
            if (visibleRanges.length <= 1) return null;
            return (
              <div className={`grid ${visibleRanges.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-2`}>
                {visibleRanges.map((opt) => {
                  const active = downloadRange === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        navigator.vibrate?.(6);
                        setDownloadRange(opt.id);
                      }}
                      className={`h-10 rounded-xl text-[13px] font-bold transition-all cursor-pointer disabled:opacity-50 ${
                        active
                          ? 'bg-[#0e7490] text-white shadow-sm'
                          : 'bg-b-surface1 border border-s-subtle text-t-secondary hover:text-t-primary'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            );
          })()}

          <div className="flex items-center justify-between pt-1 text-[12px]">
            <span className="font-semibold text-t-secondary">
              {isAllDownloaded ? 'Status' : 'Available to download'}
            </span>
            <span
              className={`font-extrabold tabular-nums ${
                isAllDownloaded
                  ? 'text-[#0f6b4f] dark:text-[#6ee7b7]'
                  : 'text-t-primary'
              }`}
            >
              {isAllDownloaded
                ? 'All Downloaded'
                : estimateLoading && !syncEstimate
                  ? 'Checking...'
                  : syncEstimate
                    ? formatBytes(syncEstimate.estimatedBytes)
                    : 'Connect to check'}
            </span>
          </div>
        </section>

        {/* Progress Bar */}
        {(busy || downloadProgress) && (
          <div className="rounded-[18px] bg-b-surface2 border border-s-subtle p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[12px] font-bold">
              <span className="text-t-secondary truncate">
                {downloadProgress?.label || syncStageLabel || 'Syncing...'}
              </span>
              <span className="text-[#0e7490] dark:text-[#67e8f9] tabular-nums">{pct}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-b-surface1 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0e7490] dark:bg-[#22d3ee] transition-all duration-300"
                style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
              />
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-1 gap-2.5 pt-1">
          <button
            type="button"
            disabled={!isOnline || busy}
            onClick={handleSyncNow}
            className="h-12 w-full rounded-2xl bg-[#0e7490] text-white text-[15px] font-extrabold flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-transform cursor-pointer disabled:opacity-50"
          >
            {syncing || cacheSyncing ? <SpinnerIcon /> : null}
            <span>{totalDrafts > 0 ? `Sync Now (${totalDrafts} drafts)` : 'Sync Now'}</span>
          </button>

          <button
            type="button"
            disabled={!isOnline || busy || isAllDownloaded}
            onClick={handleDownload}
            className={`h-12 w-full rounded-2xl text-[15px] font-extrabold flex items-center justify-center gap-2 active:scale-[0.99] transition-transform cursor-pointer disabled:opacity-70 ${
              isAllDownloaded && !downloading
                ? 'bg-[#0f6b4f]/15 border border-[#0f6b4f]/35 text-[#0f6b4f] dark:text-[#6ee7b7]'
                : 'bg-b-surface2 border border-s-stroke2 text-t-primary'
            }`}
          >
            {downloading ? <SpinnerIcon /> : null}
            <span>
              {downloading
                ? `Downloading ${pct}%`
                : isAllDownloaded
                  ? 'All Downloaded'
                  : 'Download Offline Data'}
            </span>
          </button>
        </div>
      </div>
    </GlassSheet>
  );
}
