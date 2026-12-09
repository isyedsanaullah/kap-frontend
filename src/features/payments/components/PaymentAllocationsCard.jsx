import { Link } from 'react-router-dom';
import { ArrowRight01Icon, Invoice01Icon } from '@hugeicons/core-free-icons';
import { Button, Card, Label } from '../../../components/ui';
import { DataTable } from '../../../components/shared/DataTable';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

/**
 * Pure JSX sales allocation table & summary card for PaymentDetail.
 */
export default function PaymentAllocationsCard({
  batch,
  allocations = [],
  clearedSalesCount = 0,
  partialSalesCount = 0,
  onNavigateSale,
}) {
  const columns = [
    {
      key: 'invoice',
      header: 'Invoice ID',
      render: (a) => {
        const saleId = (a.sale?._id || a.sale)?.toString() || '';
        const invNo = a.sale?.invoiceNumber || (saleId ? `INV-${saleId.slice(-6).toUpperCase()}` : 'INV-UNKNOWN');
        return (
          <div>
            <Link to={`/sales/${saleId}`} className="font-mono font-bold text-primary-01 hover:underline">
              {invNo}
            </Link>
            {a.sale?.createdAt && <p className="text-caption text-t-tertiary mt-0.5">{fmtDate(a.sale.createdAt)}</p>}
          </div>
        );
      },
    },
    {
      key: 'applied',
      header: 'Applied Amount',
      align: 'right',
      render: (a) => (
        <span className="font-mono font-bold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
          PKR {fmt(a.appliedAmount)}
        </span>
      ),
    },
    {
      key: 'before',
      header: 'Due Before',
      align: 'right',
      render: (a) => <span className="font-mono text-t-secondary tabular-nums">PKR {fmt(a.saleDueBefore)}</span>,
    },
    {
      key: 'after',
      header: 'Due After',
      align: 'right',
      render: (a) => {
        const isCleared = (a.saleDueAfter || 0) <= 0;
        return (
          <span
            className={`font-mono font-bold tabular-nums ${
              isCleared ? 'text-[#1E7B3A] dark:text-[#3DBE63]' : 'text-[#B91C1C] dark:text-[#F87171]'
            }`}
          >
            PKR {fmt(a.saleDueAfter)}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (a) =>
        (a.saleDueAfter || 0) <= 0 ? (
          <Label variant="green">Cleared</Label>
        ) : (
          <Label variant="red">PKR {fmt(a.saleDueAfter)} Due</Label>
        ),
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (a) => {
        const saleId = (a.sale?._id || a.sale)?.toString() || '';
        return (
          <Button
            type="button"
            variant="stroke"
            size="xs"
            iconRight={ArrowRight01Icon}
            onClick={() => onNavigateSale(saleId)}
          >
            View Sale
          </Button>
        );
      },
    },
  ];

  return (
    <Card
      title={`Sales Fulfilled by Payment (${allocations.length})`}
      subtitle="Every invoice where funds were applied chronologically"
      icon={Invoice01Icon}
      noPadding
      headContent={
        <div className="flex flex-wrap items-center gap-2">
          <Label variant="green">{clearedSalesCount} Cleared</Label>
          {partialSalesCount > 0 && <Label variant="yellow">{partialSalesCount} Partial</Label>}
        </div>
      }
    >
      <DataTable
        columns={columns}
        rows={allocations}
        rowKey={(a, idx) => a._id || idx}
        emptyState={{
          icon: Invoice01Icon,
          title: 'No linked invoices',
          description: 'No sales were linked with this payment record.',
        }}
        renderMobileCard={(a) => {
          const saleId = (a.sale?._id || a.sale)?.toString() || '';
          const invNo = a.sale?.invoiceNumber || (saleId ? `INV-${saleId.slice(-6).toUpperCase()}` : 'INV-UNKNOWN');
          const isCleared = (a.saleDueAfter || 0) <= 0;

          return (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Link to={`/sales/${saleId}`} className="font-mono font-bold text-primary-01 hover:underline">
                  {invNo}
                </Link>
                {isCleared ? <Label variant="green">Cleared</Label> : <Label variant="red">PKR {fmt(a.saleDueAfter)} Due</Label>}
              </div>
              <div className="flex items-center justify-between text-caption">
                <span className="text-t-secondary">Before: PKR {fmt(a.saleDueBefore)}</span>
                <span className="font-mono font-bold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
                  Applied: PKR {fmt(a.appliedAmount)}
                </span>
              </div>
            </div>
          );
        }}
      />

      {allocations.length > 0 && (
        <div className="px-6 max-md:px-4 py-4 border-t border-s-subtle bg-b-surface1 flex flex-wrap items-center justify-between gap-3 text-body-2 font-semibold">
          <span className="text-t-primary">TOTAL APPLIED ({allocations.length} SALES)</span>
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-caption text-t-secondary font-normal">
              {clearedSalesCount} sales cleared of debt
            </span>
            <span className="font-mono font-bold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
              PKR {fmt(batch?.totalAmount)}
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}
