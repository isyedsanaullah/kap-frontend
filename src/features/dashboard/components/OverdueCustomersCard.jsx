import {
  AlertDiamondIcon,
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { Button, Card } from '../../../components/ui';
import { HugeIcon } from '../../../components/icons/HugeIcon';

const fmt = (v) => (Number(v) || 0).toLocaleString();

/**
 * Pure JSX Top Overdue Customers card matching Dashboard height symmetry.
 */
export default function OverdueCustomersCard({
  topOverdue = [],
  totalOverdueAmount = 0,
  overdueCount = 0,
  maxDue = 1,
  onNavigate,
}) {
  return (
    <Card
      title="Top Overdue Payments"
      subtitle="Highest pending customer balances"
      icon={Clock01Icon}
      headContent={
        <Button
          variant="stroke"
          size="xs"
          iconRight={ArrowRight01Icon}
          onClick={() => onNavigate('/due-reminders')}
        >
          Reminders
        </Button>
      }
      className="flex flex-col justify-between"
    >
      <div className="space-y-4">
        {/* Summary tiles */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl p-3.5 bg-b-surface1 border border-s-subtle space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-caption font-semibold text-t-secondary">Total Outstanding</span>
              <HugeIcon icon={AlertDiamondIcon} size={16} tone="warning" />
            </div>
            <p className="text-sub-title-1 sm:text-h6 font-mono font-bold text-[#B45309] dark:text-[#FBBF24] tabular-nums truncate">
              PKR {fmt(totalOverdueAmount)}
            </p>
            <p className="text-[11px] text-t-tertiary">Across all customer sales</p>
          </div>

          <div className="rounded-2xl p-3.5 bg-b-surface1 border border-s-subtle space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-caption font-semibold text-t-secondary">Overdue Accounts</span>
              <HugeIcon icon={UserGroupIcon} size={16} tone="brand" />
            </div>
            <p className="text-sub-title-1 sm:text-h6 font-mono font-bold text-t-primary tabular-nums truncate">
              {Number(overdueCount).toLocaleString()}
            </p>
            <p className="text-[11px] text-t-tertiary">Customers with balances</p>
          </div>
        </div>

        {/* Scrollable top 10 debtors */}
        <div className="h-[460px] overflow-y-auto custom-scroll pr-1 space-y-2 border-t border-s-subtle pt-3">
          {topOverdue.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <div className="flex items-center justify-center size-12 rounded-2xl bg-[#289A48]/10 text-[#1E7B3A] dark:text-[#3DBE63] mb-2.5">
                <HugeIcon icon={CheckmarkCircle02Icon} size={24} tone="inherit" />
              </div>
              <p className="text-sub-title-2 font-bold text-t-primary">No overdue balances</p>
              <p className="text-caption text-t-secondary mt-0.5">
                All customer accounts are settled.
              </p>
            </div>
          ) : (
            topOverdue.map((c, i) => {
              const due = Number(c.dueRemainings) || 0;
              const ratio = Math.min((due / Math.max(maxDue, 1)) * 100, 100);
              const rankBadge =
                i === 0
                  ? 'bg-[#D97706] text-white'
                  : i === 1
                    ? 'bg-primary-01/15 text-primary-01'
                    : i === 2
                      ? 'bg-[#B45309]/20 text-[#B45309] dark:text-[#FBBF24]'
                      : 'bg-b-surface2 text-t-secondary border border-s-subtle';

              return (
                <button
                  key={c._id || i}
                  type="button"
                  onClick={() => onNavigate(`/customers/${c._id}`)}
                  className="w-full rounded-2xl bg-b-surface1 hover:bg-b-highlight/70 border border-s-subtle hover:border-s-highlight p-3 text-left transition-colors group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`size-7 rounded-xl flex items-center justify-center text-caption font-bold shrink-0 ${rankBadge}`}
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sub-title-2 font-bold text-t-primary group-hover:text-primary-01 transition-colors truncate">
                          {c.name}
                        </p>
                        <p className="text-caption text-t-tertiary truncate">
                          {c.companyName || c.phone || 'Customer Account'}
                          {c.unpaidInvoicesCount ? ` • ${c.unpaidInvoicesCount} invoices` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <span className="block text-sub-title-2 font-mono font-bold text-[#B45309] dark:text-[#FBBF24] tabular-nums">
                          PKR {fmt(due)}
                        </span>
                        <span className="text-[11px] text-t-tertiary">Outstanding</span>
                      </div>
                      <HugeIcon icon={ArrowRight01Icon} size={15} tone="muted" />
                    </div>
                  </div>

                  <div className="mt-2.5 w-full bg-b-depth2 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#D97706] transition-all duration-300"
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="pt-2 border-t border-s-subtle flex items-center justify-between text-caption text-t-secondary">
          <span>{topOverdue.length} top debtor accounts displayed</span>
          <button
            type="button"
            onClick={() => onNavigate('/due-reminders')}
            className="inline-flex items-center gap-1 font-semibold text-primary-01 hover:underline cursor-pointer"
          >
            <span>Send Reminders</span>
            <HugeIcon icon={ArrowRight01Icon} size={13} tone="inherit" />
          </button>
        </div>
      </div>
    </Card>
  );
}
