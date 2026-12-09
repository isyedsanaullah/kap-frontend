import { Link } from 'react-router-dom';
import { ArrowDown01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { Button, Label } from '../../../components/ui';
import { HugeIcon } from '../../../components/icons/HugeIcon';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
const fmtTime = (d) =>
  d ? new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '';

/**
 * Pure JSX expandable payment event row + sale allocation drawer.
 */
export default function PaymentEventRow({ group, expanded, onToggle }) {
  return (
    <div className="transition-colors">
      <div
        onClick={onToggle}
        className="flex flex-col lg:flex-row lg:items-center gap-3 px-6 max-md:px-4 py-4 hover:bg-b-highlight/50 cursor-pointer transition-colors"
      >
        <div className="flex-1 grid grid-cols-2 sm:grid-cols-5 gap-3 text-body-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-t-tertiary mb-0.5">
              Customer
            </p>
            <p className="font-semibold text-t-primary truncate">
              {group.customer?.name || 'Walk-in Customer'}
            </p>
            {group.customer?.phone && (
              <p className="text-caption text-t-secondary truncate">{group.customer.phone}</p>
            )}
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-t-tertiary mb-0.5">
              Amount Received
            </p>
            <p className="font-mono font-bold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
              PKR {fmt(group.totalAmount)}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-t-tertiary mb-0.5">
              Method
            </p>
            <Label variant={group.paymentMethod === 'Cash' ? 'yellow' : 'blue'}>
              {group.paymentMethod || 'Cash'}
            </Label>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-t-tertiary mb-0.5">
              Date & Time
            </p>
            <p className="text-caption font-semibold text-t-primary">{fmtDate(group.date)}</p>
            <p className="text-[11px] text-t-tertiary">{fmtTime(group.date)}</p>
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-t-tertiary mb-0.5">
              Received By
            </p>
            <p className="text-caption font-medium text-t-primary truncate">
              {group.receivedBy?.name || 'Admin'}
            </p>
            {group.note && (
              <p className="text-[11px] text-t-tertiary truncate" title={group.note}>
                &ldquo;{group.note}&rdquo;
              </p>
            )}
          </div>
        </div>

        <div
          className="flex items-center justify-between lg:justify-end gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-s-subtle shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <Link to={`/payment-history/${group.batchId}`}>
            <Button type="button" variant="stroke" size="xs" iconRight={ArrowRight01Icon}>
              Details
            </Button>
          </Link>

          <button
            type="button"
            onClick={onToggle}
            aria-label="Toggle sales breakdown"
            className="flex items-center justify-center size-8 rounded-full bg-b-surface1 border border-s-subtle text-t-secondary hover:text-t-primary transition-colors cursor-pointer"
          >
            <HugeIcon
              icon={ArrowDown01Icon}
              size={15}
              tone="inherit"
              className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="bg-b-surface1/80 px-6 max-md:px-4 py-4 border-t border-s-subtle space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-caption font-semibold text-t-tertiary uppercase tracking-wider">
              Sales fulfilled by this payment ({group.allocations.length})
            </p>
            <Link
              to={`/payment-history/${group.batchId}`}
              className="inline-flex items-center gap-1 text-caption font-semibold text-primary-01 hover:underline"
            >
              <span>Open Full Payment Detail Page</span>
              <HugeIcon icon={ArrowRight01Icon} size={13} tone="inherit" />
            </Link>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-s-subtle bg-b-surface2">
            <table className="w-full text-caption border-collapse">
              <thead>
                <tr className="border-b border-s-subtle bg-b-depth2/60 text-t-tertiary uppercase tracking-wider">
                  <th className="text-left px-4 py-2.5 font-semibold">Invoice ID</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Applied</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Due Before</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Due After</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-s-subtle">
                {group.allocations.map((a) => {
                  const saleId = (a.sale?._id || a.sale)?.toString();
                  const invNo =
                    a.sale?.invoiceNumber || (saleId ? `INV-${saleId.slice(-6).toUpperCase()}` : 'INV-—');
                  return (
                    <tr key={a._id} className="hover:bg-b-highlight/50 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold">
                        <Link to={`/sales/${saleId}`} className="text-primary-01 hover:underline">
                          {invNo}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
                        PKR {fmt(a.appliedAmount)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-t-secondary tabular-nums">
                        PKR {fmt(a.saleDueBefore)}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right font-mono font-bold tabular-nums ${
                          (a.saleDueAfter || 0) > 0
                            ? 'text-[#B91C1C] dark:text-[#F87171]'
                            : 'text-[#1E7B3A] dark:text-[#3DBE63]'
                        }`}
                      >
                        PKR {fmt(a.saleDueAfter)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Link
                          to={`/sales/${saleId}`}
                          className="inline-flex items-center gap-1 text-caption font-semibold text-primary-01 hover:underline"
                        >
                          View Sale
                          <HugeIcon icon={ArrowRight01Icon} size={12} tone="inherit" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
