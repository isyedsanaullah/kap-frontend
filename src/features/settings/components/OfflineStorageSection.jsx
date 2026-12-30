import { useEffect } from 'react';
import {
  CheckmarkCircle02Icon,
  Download04Icon,
  RefreshIcon,
  SmartPhone01Icon,
} from '@hugeicons/core-free-icons';
import { useOffline } from '../../../context/OfflineContext';
import { Button, Card, Label } from '../../../components/ui';
import { SegmentedControl } from '../../../components/shared/SegmentedControl';
import { HugeIcon } from '../../../components/icons/HugeIcon';
import { useToast } from '../../../components/shared/toastContext';
import { formatBytes } from '../../../utils/formatBytes';

const RANGE_OPTIONS = [
  { id: '1y', label: '1 Year' },
  { id: '2y', label: '2 Years' },
  { id: 'all', label: 'All Time' },
];

export default function OfflineStorageSection() {
  const { toast } = useToast();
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
    syncPercent,
    syncStageLabel,
    downloadProgress,
    lastSyncedAtFmt,
    downloadAll,
    fetchSyncEstimate,
  } = useOffline();

  useEffect(() => {
    fetchSyncEstimate(downloadRange);
  }, [fetchSyncEstimate, downloadRange]);

  const activeBusy = downloading || cacheSyncing;
  const pct =
    typeof downloadProgress?.percent === 'number'
      ? downloadProgress.percent
      : typeof syncPercent === 'number'
        ? syncPercent
        : 0;

  const estCounts = syncEstimate?.counts || {};
  const localCounts = localStats?.counts || {};
  const pendingNew = syncEstimate?.newCounts?.total || 0;

  const handleDownloadNow = async () => {
    if (!isOnline) {
      toast.error('You are offline');
      return;
    }
    const res = await downloadAll(downloadRange);
    if (res?.success) {
      toast.success('All selected offline data downloaded');
    } else if (res?.error) {
      toast.error(res.error);
    }
  };

  return (
    <Card
      title="Offline Device Storage"
      subtitle="Keep all products, customers, profile photo, and chosen sales & payment history locally on this device"
      icon={SmartPhone01Icon}
      headContent={
        <div className="flex items-center gap-2">
          <Label variant={pendingNew > 0 ? 'yellow' : 'green'}>
            Stored: {formatBytes(localStats?.estimatedBytes || 0)}
          </Label>
          <Button
            type="button"
            variant="stroke"
            size="sm"
            icon={RefreshIcon}
            loading={estimateLoading}
            disabled={!isOnline || estimateLoading || activeBusy}
            onClick={() => fetchSyncEstimate(downloadRange)}
          >
            Check
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-body-2 font-semibold text-t-primary">
              Sales & Payment History Range
            </p>
            <p className="text-caption text-t-secondary">
              Products, customers, and profile photo always download in full.
            </p>
          </div>
          {(() => {
            const visibleRanges = RANGE_OPTIONS.filter((opt) => availableRanges.includes(opt.id));
            if (visibleRanges.length <= 1) return null;
            return (
              <SegmentedControl
                value={downloadRange}
                onChange={(val) => setDownloadRange(val)}
                items={visibleRanges}
              />
            );
          })()}
        </div>

        <div className="p-4 rounded-2xl bg-b-depth2 border border-s-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-caption font-semibold uppercase tracking-wider text-t-tertiary">
              {isAllDownloaded && !activeBusy ? 'Offline Status' : 'Data able to download'}
            </p>
            {estimateLoading && !syncEstimate ? (
              <div className="h-7 w-32 rounded-lg bg-b-surface2 animate-pulse" />
            ) : isAllDownloaded && !activeBusy ? (
              <p className="text-h5 font-bold text-[#0f6b4f] dark:text-[#6ee7b7]">
                All Downloaded
              </p>
            ) : (
              <p className="text-h5 font-bold text-t-primary tabular-nums">
                {syncEstimate ? formatBytes(syncEstimate.estimatedBytes) : 'Connect to estimate'}
              </p>
            )}
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-caption text-t-secondary tabular-nums">
              <span>Products: {syncEstimate ? estCounts.products || 0 : localCounts.products || 0}</span>
              <span>Customers: {syncEstimate ? estCounts.customers || 0 : localCounts.customers || 0}</span>
              <span>Sales: {syncEstimate ? estCounts.sales || 0 : localCounts.sales || 0}</span>
              {(estCounts.payments > 0 || localCounts.payments > 0) && (
                <span>Payments: {syncEstimate ? estCounts.payments || 0 : localCounts.payments || 0}</span>
              )}
              <span>Profile Photo</span>
            </div>
          </div>

          <Button
            type="button"
            variant={isAllDownloaded && !activeBusy ? 'success' : 'primary'}
            icon={isAllDownloaded && !activeBusy ? CheckmarkCircle02Icon : Download04Icon}
            loading={downloading}
            disabled={!isOnline || activeBusy || isAllDownloaded}
            onClick={handleDownloadNow}
            className="shrink-0"
          >
            {downloading ? `Downloading ${pct}%` : isAllDownloaded ? 'All Downloaded' : 'Download Now'}
          </Button>
        </div>

        {(activeBusy || downloadProgress) && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-caption">
              <span className="font-medium text-t-secondary">
                {downloadProgress?.label || syncStageLabel || 'Syncing…'}
              </span>
              <span className="font-mono font-bold text-t-primary tabular-nums">{pct}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-b-depth2 overflow-hidden">
              <div
                className="h-full rounded-full bg-primary-01 transition-all duration-300"
                style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-t-secondary">
          <span className="inline-flex items-center gap-1.5">
            <HugeIcon
              icon={CheckmarkCircle02Icon}
              size={15}
              tone={lastSyncedAtFmt ? 'success' : 'muted'}
            />
            {lastSyncedAtFmt ? `Last synced: ${lastSyncedAtFmt}` : 'Not downloaded to this device yet'}
          </span>
          {pendingNew > 0 && isOnline && !activeBusy && (
            <span className="font-semibold text-[#B45309] dark:text-[#FBBF24]">
              {pendingNew} new change{pendingNew > 1 ? 's' : ''} ready to sync
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}
