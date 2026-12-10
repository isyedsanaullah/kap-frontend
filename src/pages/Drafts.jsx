// src/pages/Drafts.jsx
import { useEffect, useState } from 'react';
import {
  Add01Icon,
  AlertCircleIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  CloudUploadIcon,
  Delete02Icon,
  Download04Icon,
  File02Icon,
  Invoice01Icon,
  MoneyReceive01Icon,
  PackageIcon,
  RefreshIcon,
  SmartPhone01Icon,
  UserGroupIcon,
  Wifi01Icon,
  WifiDisconnected01Icon,
} from '@hugeicons/core-free-icons';
import { useOffline, DRAFT_META } from '../context/OfflineContext';
import ContentArea from '../components/layout/ContentArea';
import { usePageHeader } from '../context/headerContext';
import { Button, Card, CenteredModal, ConfirmModal, Label } from '../components/ui';
import { AlertBox } from '../components/shared/AlertBox';
import { EmptyState } from '../components/shared/EmptyState';
import { SegmentedControl } from '../components/shared/SegmentedControl';
import { StatStrip } from '../components/shared/StatStrip';
import { useToast } from '../components/shared/toastContext';
import { HugeIcon } from '../components/icons/HugeIcon';

const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${d.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })} ${d.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })}`;
};

const getDraftIcon = (type = '') => {
  const upper = String(type).toUpperCase();
  if (upper.includes('SALE')) return Invoice01Icon;
  if (upper.includes('PRODUCT')) return PackageIcon;
  if (upper.includes('STOCK')) return Add01Icon;
  if (upper.includes('CUSTOMER')) return UserGroupIcon;
  if (upper.includes('PAYMENT')) return MoneyReceive01Icon;
  return File02Icon;
};

function SyncResultsModal({ results, onClose }) {
  const ok = results.filter((r) => r.success).length;
  const fail = results.filter((r) => !r.success).length;

  return (
    <CenteredModal
      open
      onClose={onClose}
      title="Sync Complete"
      subtitle={`${ok} succeeded${fail > 0 ? `, ${fail} failed` : ''}`}
      icon={fail > 0 ? AlertCircleIcon : CheckmarkCircle02Icon}
      tone={fail > 0 ? 'warning' : 'accent'}
      maxWidth="max-w-md"
      footer={
        <Button type="button" variant="primary" fullWidth onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-2.5 max-h-64 overflow-y-auto custom-scroll">
        {results.map((r, i) => (
          <div
            key={i}
            className={`flex items-start gap-3 px-3.5 py-2.5 rounded-2xl border text-caption ${
              r.success
                ? 'bg-[#289A48]/10 border-[#289A48]/25 text-[#1E7B3A] dark:text-[#3DBE63]'
                : 'bg-[#DC2626]/10 border-[#DC2626]/25 text-[#B91C1C] dark:text-[#F87171]'
            }`}
          >
            <HugeIcon
              icon={r.success ? CheckmarkCircle02Icon : AlertCircleIcon}
              size={16}
              tone="inherit"
              className="mt-0.5 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-t-primary truncate">{r.label}</p>
              {!r.success && r.error && <p className="opacity-85 truncate mt-0.5">{r.error}</p>}
            </div>
          </div>
        ))}
      </div>
    </CenteredModal>
  );
}

function DraftCard({ draft, onSync, onDelete, onRetry, syncing }) {
  const meta = DRAFT_META[draft.type] || { label: draft.type };
  const isSelf = syncing === draft.localId;
  const icon = getDraftIcon(draft.type);

  const statusBadge =
    draft.status === 'pending'
      ? { variant: 'yellow', text: 'Pending' }
      : draft.status === 'failed'
        ? { variant: 'red', text: 'Failed' }
        : { variant: 'green', text: 'Synced' };

  return (
    <Card>
      <div className="flex items-start gap-4">
        <div className="flex items-center justify-center size-11 rounded-2xl bg-b-surface1 border border-s-subtle shrink-0">
          <HugeIcon icon={icon} size={20} tone="brand" />
        </div>

        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="min-w-0">
              <p className="text-sub-title-2 font-bold text-t-primary truncate">{draft.label}</p>
              <p className="text-caption text-t-tertiary mt-0.5">
                {meta.label ? `${meta.label} • ` : ''}
                {fmtDate(draft.createdAt)}
              </p>
            </div>
            <Label variant={statusBadge.variant}>{statusBadge.text}</Label>
          </div>

          {draft.status === 'failed' && draft.error && (
            <div className="flex items-start gap-1.5 text-caption text-[#B91C1C] dark:text-[#F87171]">
              <HugeIcon icon={AlertCircleIcon} size={14} tone="inherit" className="mt-0.5 shrink-0" />
              <span>{draft.error}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-t-secondary">
            {draft.data?.name && (
              <span>
                Name: <strong className="text-t-primary">{draft.data.name}</strong>
              </span>
            )}
            {draft.data?.quantity && (
              <span>
                Qty: <strong className="text-t-primary">+{draft.data.quantity}</strong>
              </span>
            )}
            {draft.data?.totalAmount !== undefined && (
              <span>
                Amount: <strong className="text-t-primary font-mono">PKR {Number(draft.data.totalAmount).toLocaleString()}</strong>
              </span>
            )}
            {draft.data?.phone && (
              <span>
                Phone: <strong className="text-t-primary">{draft.data.phone}</strong>
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {(draft.status === 'pending' || draft.status === 'failed') && (
              <Button
                type="button"
                variant="primary"
                size="xs"
                icon={draft.status === 'failed' ? RefreshIcon : CloudUploadIcon}
                loading={isSelf}
                disabled={Boolean(syncing)}
                onClick={() => (draft.status === 'failed' ? onRetry(draft.localId) : onSync(draft.localId))}
              >
                {isSelf ? 'Syncing...' : draft.status === 'failed' ? 'Retry' : 'Sync'}
              </Button>
            )}
            <Button
              type="button"
              variant="danger"
              size="xs"
              icon={Delete02Icon}
              disabled={Boolean(syncing)}
              onClick={() => onDelete(draft)}
            >
              Delete
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function Drafts() {
  const { toast } = useToast();
  const {
    isOnline,
    drafts,
    pendingCount,
    failedCount,
    syncing,
    syncResults,
    setSyncResults,
    syncDraft,
    syncAll,
    removeDraft,
    loadDrafts,
    downloadAll,
    downloading,
    downloadProgress,
    lastSyncedAtFmt,
  } = useOffline();

  const [filter, setFilter] = useState('all'); // all | pending | failed
  const [deletingDraft, setDeletingDraft] = useState(null);
  const [syncingOne, setSyncingOne] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDrafts();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDrafts]);

  const filtered = drafts.filter((d) => {
    if (filter === 'pending') return d.status === 'pending';
    if (filter === 'failed') return d.status === 'failed';
    return true;
  });

  const handleSync = async (localId) => {
    if (!isOnline) {
      toast.error('You are offline');
      return;
    }
    setSyncingOne(localId);
    const result = await syncDraft(localId);
    setSyncingOne(null);
    if (result?.success) toast.success(`${result.label} synced!`);
    else toast.error(result?.error || 'Sync failed');
  };

  const handleDeleteConfirm = async () => {
    if (!deletingDraft) return;
    await removeDraft(deletingDraft.localId);
    setDeletingDraft(null);
    toast.success('Draft deleted');
  };

  const handleSyncAll = async () => {
    if (!isOnline) {
      toast.error('You are offline');
      return;
    }
    await syncAll();
  };

  const totalDrafts = drafts.length;

  usePageHeader({
    title: 'Offline Drafts',
    onRefresh: loadDrafts,
    primaryAction:
      pendingCount > 0 && isOnline
        ? {
            label: syncing ? 'Syncing...' : 'Sync All',
            icon: CloudUploadIcon,
            onClick: handleSyncAll,
            loading: Boolean(syncing),
            disabled: Boolean(syncing),
          }
        : {
            label: downloading ? 'Downloading...' : 'Download All',
            shortLabel: 'Download',
            icon: Download04Icon,
            onClick: downloadAll,
            loading: downloading,
            disabled: downloading || !isOnline,
          },
  });

  const statItems = [
    { label: 'Total Drafts', value: totalDrafts, icon: File02Icon, tone: 'brand' },
    { label: 'Pending Sync', value: pendingCount, icon: Clock01Icon, tone: pendingCount > 0 ? 'warning' : 'success' },
    { label: 'Failed', value: failedCount, icon: AlertCircleIcon, tone: failedCount > 0 ? 'danger' : 'success' },
  ];

  return (
    <ContentArea>
      {/* Device Data Sync Card */}
      <Card
        title="Device Data Sync"
        subtitle="Download products, customers & sales locally for offline billing"
        icon={SmartPhone01Icon}
        headContent={
          <div className="flex items-center gap-2">
            <Label variant={isOnline ? 'green' : 'red'}>
              <span className="inline-flex items-center gap-1.5">
                <HugeIcon icon={isOnline ? Wifi01Icon : WifiDisconnected01Icon} size={13} tone="inherit" />
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </Label>
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={Download04Icon}
              loading={downloading}
              disabled={downloading || !isOnline}
              onClick={downloadAll}
            >
              {downloading ? 'Downloading...' : 'Download All'}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          {lastSyncedAtFmt ? (
            <div className="flex items-center gap-2 text-caption text-[#1E7B3A] dark:text-[#3DBE63] font-medium">
              <HugeIcon icon={CheckmarkCircle02Icon} size={15} tone="inherit" />
              <span>Last synced: {lastSyncedAtFmt}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-caption text-[#B45309] dark:text-[#FBBF24] font-medium">
              <HugeIcon icon={AlertCircleIcon} size={15} tone="inherit" />
              <span>No local snapshot yet — download data while online.</span>
            </div>
          )}

          {downloadProgress && (
            <div className="space-y-1.5">
              {downloadProgress.error ? (
                <p className="text-caption text-[#B91C1C] dark:text-[#F87171]">{downloadProgress.label}</p>
              ) : downloadProgress.done ? (
                <p className="text-caption text-[#1E7B3A] dark:text-[#3DBE63]">{downloadProgress.label}</p>
              ) : (
                <>
                  <div className="flex justify-between text-caption text-t-secondary">
                    <span>{downloadProgress.label}</span>
                    <span className="font-mono font-bold tabular-nums">
                      {typeof downloadProgress.percent === 'number'
                        ? `${downloadProgress.percent}%`
                        : `${Math.round((downloadProgress.step / Math.max(1, downloadProgress.total)) * 100)}%`}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-b-depth2 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary-01 rounded-full transition-all duration-300"
                      style={{
                        width: `${
                          typeof downloadProgress.percent === 'number'
                            ? downloadProgress.percent
                            : (downloadProgress.step / Math.max(1, downloadProgress.total)) * 100
                        }%`,
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </Card>

      <StatStrip items={statItems} />

      {pendingCount > 0 && isOnline && (
        <AlertBox
          variant="info"
          icon={CloudUploadIcon}
          title={`Ready to sync ${pendingCount} pending draft${pendingCount > 1 ? 's' : ''}`}
          description="You are online — push queued offline changes to the server."
          action={
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={CloudUploadIcon}
              loading={Boolean(syncing)}
              disabled={Boolean(syncing)}
              onClick={handleSyncAll}
            >
              {syncing ? 'Syncing...' : 'Sync All'}
            </Button>
          }
        />
      )}

      {!isOnline && pendingCount > 0 && (
        <AlertBox
          variant="warning"
          icon={WifiDisconnected01Icon}
          title="You are offline"
          description={`${pendingCount} draft${pendingCount > 1 ? 's' : ''} will sync automatically when your connection returns.`}
        />
      )}

      {totalDrafts > 0 && (
        <SegmentedControl
          value={filter}
          onChange={setFilter}
          items={[
            { id: 'all', label: 'All', count: totalDrafts },
            { id: 'pending', label: 'Pending', count: pendingCount },
            { id: 'failed', label: 'Failed', count: failedCount },
          ]}
        />
      )}

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={totalDrafts === 0 ? CheckmarkCircle02Icon : File02Icon}
            title={totalDrafts === 0 ? 'No drafts yet' : 'No drafts in this filter'}
            description={
              totalDrafts === 0
                ? 'Operations created while offline will appear here before syncing.'
                : 'Try switching the status filter above.'
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((draft) => (
            <DraftCard
              key={draft.localId}
              draft={draft}
              onSync={handleSync}
              onRetry={handleSync}
              onDelete={setDeletingDraft}
              syncing={syncingOne}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletingDraft)}
        onClose={() => setDeletingDraft(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Draft?"
        subtitle={deletingDraft?.label}
        message={`"${deletingDraft?.label || 'This draft'}" will be permanently removed from your offline queue.`}
        confirmLabel="Delete"
        variant="danger"
      />

      {syncResults && <SyncResultsModal results={syncResults} onClose={() => setSyncResults(null)} />}
    </ContentArea>
  );
}
