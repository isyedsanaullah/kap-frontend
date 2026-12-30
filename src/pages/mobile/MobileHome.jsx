import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight01Icon, CloudUploadIcon } from '@hugeicons/core-free-icons';
import { useAuth } from '../../context/AuthContext';
import { useOffline } from '../../context/OfflineContext';
import { useMobileActions } from '../../context/mobileActionsContext';
import { HugeIcon, IconBadge } from '../../components/icons/HugeIcon';
import MobileActionCards from './MobileActionCards';
import MobileRecentActivity from './MobileRecentActivity';
import MobileSyncOptionsSheet from './MobileSyncOptionsSheet';
import useMobileCardGraphs from './useMobileCardGraphs';
import { pop } from './pop';

/**
 * Action-First Phone Home (< 768px)
 * Composes:
 * - MobileHomeBg (fixed sweeping 3-line background SVG behind glass cards)
 * - Offline / Pending Drafts alert strip (when applicable)
 * - MobileActionCards (swipe carousel with bg graphs & frosted glass overlay + Admin Export bar)
 * - MobileRecentActivity (frosted glass Sales / Payments feed)
 */
export default function MobileHome() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    isOnline,
    pendingCount,
    failedCount,
    localStats,
    syncing,
    cacheSyncing,
    downloading,
    syncAll,
    checkAndSyncNewData,
  } = useOffline();
  const { openReceivePayment, openAddStock, openAddCustomer, openAddProduct, openExport } =
    useMobileActions();
  const { data: graphData } = useMobileCardGraphs(isOnline);
  const [syncSheetOpen, setSyncSheetOpen] = useState(false);

  const isAdmin = user?.role === 'admin';
  const totalDraftIssues = pendingCount + failedCount;
  const isAnySyncing = syncing || cacheSyncing || downloading;

  const handleQuickSync = async () => {
    if (!isOnline) {
      pop.error('Offline');
      setSyncSheetOpen(true);
      return;
    }
    if (totalDraftIssues > 0) {
      const res = await syncAll();
      if (res?.okCount > 0 && res?.failCount === 0) {
        pop.added(`${res.okCount} synced`);
      } else if (res?.failCount > 0) {
        pop.error(`${res.failCount} failed`);
      }
      window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
      return;
    }
    const res = await checkAndSyncNewData({ silent: false });
    window.dispatchEvent(new CustomEvent('kap-mobile-refresh'));
    pop.info(res?.synced ? 'Synced' : 'Up to date');
  };

  return (
    <div className="space-y-4">
      {(!isOnline || totalDraftIssues > 0) && (
        <button
          type="button"
          onClick={() => navigate('/drafts')}
          className="mhome-alert-glass w-full flex items-center justify-between gap-3 p-3.5 rounded-3xl border border-[#F97316]/35 shadow-widget text-left active:scale-[0.99] transition-transform cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <IconBadge
              icon={CloudUploadIcon}
              size={18}
              className="bg-[#F97316]/12 text-[#B45309] dark:text-[#FB923C]"
            />
            <div className="min-w-0">
              <p className="text-sub-title-2 font-bold text-t-primary truncate">
                {!isOnline ? 'Working Offline' : 'Offline Drafts Ready'}
              </p>
              <p className="text-caption text-t-secondary truncate">
                {totalDraftIssues > 0
                  ? `${pendingCount} pending${failedCount > 0 ? `, ${failedCount} failed` : ''} — tap to review & sync`
                  : 'Sales, payments, stock & customers queue safely offline'}
              </p>
            </div>
          </div>
          <HugeIcon icon={ArrowRight01Icon} size={18} tone="muted" />
        </button>
      )}

      <MobileActionCards
        isAdmin={isAdmin}
        graphData={graphData}
        syncMeta={{ localStats, pendingCount: totalDraftIssues, isSyncing: isAnySyncing }}
        onReceivePayment={() => openReceivePayment()}
        onAddStock={() => openAddStock()}
        onAddCustomer={() => openAddCustomer()}
        onAddProduct={() => openAddProduct()}
        onSyncNow={handleQuickSync}
        onViewPayments={isAdmin ? () => navigate('/payment-history') : undefined}
        onViewStock={() => navigate('/stock')}
        onViewCustomers={() => navigate('/customers')}
        onViewProducts={() => navigate('/products')}
        onOpenSyncOptions={() => setSyncSheetOpen(true)}
        onExport={() => openExport()}
      />

      <MobileRecentActivity isOnline={isOnline} isAdmin={isAdmin} onNavigate={navigate} />

      {syncSheetOpen && <MobileSyncOptionsSheet onClose={() => setSyncSheetOpen(false)} />}
    </div>
  );
}
