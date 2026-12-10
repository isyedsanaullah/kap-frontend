import { useNavigate } from 'react-router-dom';
import { ArrowRight01Icon, CloudUploadIcon } from '@hugeicons/core-free-icons';
import { useAuth } from '../../context/AuthContext';
import { useOffline } from '../../context/OfflineContext';
import { useMobileActions } from '../../context/mobileActionsContext';
import { HugeIcon, IconBadge } from '../../components/icons/HugeIcon';
import MobileActionCards from './MobileActionCards';
import MobileRecentActivity from './MobileRecentActivity';

/**
 * Action-First Phone Home (< 768px)
 * Composes:
 * - Offline / Pending Drafts alert strip (when applicable)
 * - MobileActionCards (3D swipe carousel + Admin Export card)
 * - MobileRecentActivity (box-free Sales / Payments feed)
 */
export default function MobileHome() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isOnline, pendingCount, failedCount } = useOffline();
  const { openReceivePayment, openAddStock, openAddCustomer, openAddProduct, openExport } =
    useMobileActions();

  const isAdmin = user?.role === 'admin';
  const totalDraftIssues = pendingCount + failedCount;

  return (
    <div className="space-y-4">
      {(!isOnline || totalDraftIssues > 0) && (
        <button
          type="button"
          onClick={() => navigate('/drafts')}
          className="w-full flex items-center justify-between gap-3 p-3.5 rounded-3xl bg-b-surface2 border border-[#F97316]/35 shadow-widget text-left active:scale-[0.99] transition-transform cursor-pointer"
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
        onReceivePayment={() => openReceivePayment()}
        onAddStock={() => openAddStock()}
        onAddCustomer={() => openAddCustomer()}
        onAddProduct={() => openAddProduct()}
        onViewPayments={isAdmin ? () => navigate('/payment-history') : undefined}
        onViewStock={() => navigate('/stock')}
        onViewCustomers={() => navigate('/customers')}
        onViewProducts={() => navigate('/products')}
        onExport={() => openExport()}
      />

      <MobileRecentActivity isOnline={isOnline} isAdmin={isAdmin} onNavigate={navigate} />
    </div>
  );
}
