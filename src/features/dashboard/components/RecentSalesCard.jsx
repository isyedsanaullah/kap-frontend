import { ArrowRight01Icon, Invoice01Icon } from '@hugeicons/core-free-icons';
import { Button, Card, Label } from '../../../components/ui';
import { DataTable } from '../../../components/shared/DataTable';
import { HugeIcon } from '../../../components/icons/HugeIcon';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';

/**
 * Pure JSX Recent Sales table card with mobile stacked cards.
 */
export default function RecentSalesCard({ recentSales = [], onNavigate }) {
  const columns = [
    {
      key: 'invoice',
      header: 'Invoice #',
      render: (s) => (
        <span className="font-mono text-caption font-bold text-primary-01">
          {s.invoiceNumber || s._id?.slice(-6).toUpperCase()}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (s) => (
        <span className="font-semibold text-t-primary">{s.customer?.name || 'Cash Customer'}</span>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (s) => <span className="text-caption text-t-secondary">{fmtDate(s.createdAt)}</span>,
    },
    {
      key: 'total',
      header: 'Total Amount',
      align: 'right',
      render: (s) => (
        <span className="font-mono font-bold text-t-primary tabular-nums">
          PKR {fmt(s.totalAmount)}
        </span>
      ),
    },
    {
      key: 'paid',
      header: 'Paid',
      align: 'right',
      render: (s) => (
        <span className="font-mono text-caption font-semibold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
          PKR {fmt(s.paidAmount)}
        </span>
      ),
    },
    {
      key: 'due',
      header: 'Balance Due',
      align: 'right',
      render: (s) => {
        const due = Math.max((Number(s.totalAmount) || 0) - (Number(s.paidAmount) || 0), 0);
        return (
          <span className="font-mono text-caption font-bold text-[#B45309] dark:text-[#FBBF24] tabular-nums">
            {due > 0 ? `PKR ${fmt(due)}` : '—'}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (s) => {
        const total = Number(s.totalAmount) || 0;
        const paid = Number(s.paidAmount) || 0;
        const due = Math.max(total - paid, 0);
        if (due <= 0) return <Label variant="green">Paid</Label>;
        if (paid > 0) return <Label variant="yellow">Partial</Label>;
        return <Label variant="red">Unpaid</Label>;
      },
    },
  ];

  return (
    <Card
      title="Recent Sales"
      subtitle="Click any invoice row to inspect sale details"
      icon={Invoice01Icon}
      noPadding
      headContent={
        <Button
          variant="stroke"
          size="xs"
          iconRight={ArrowRight01Icon}
          onClick={() => onNavigate('/sales')}
        >
          View All
        </Button>
      }
    >
      <DataTable
        columns={columns}
        rows={recentSales}
        rowKey="_id"
        onRowClick={(s) => onNavigate(`/sales/${s._id}`)}
        emptyState={{
          icon: Invoice01Icon,
          title: 'No sales recorded for this period',
          description: 'Transactions created during the selected timeframe will appear here.',
        }}
        renderMobileCard={(s) => {
          const total = Number(s.totalAmount) || 0;
          const paid = Number(s.paidAmount) || 0;
          const due = Math.max(total - paid, 0);
          const statusLabel = due <= 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';
          const statusVariant = due <= 0 ? 'green' : paid > 0 ? 'yellow' : 'red';

          return (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-caption font-bold text-primary-01">
                  {s.invoiceNumber || s._id?.slice(-6).toUpperCase()}
                </span>
                <Label variant={statusVariant}>{statusLabel}</Label>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sub-title-2 font-semibold text-t-primary truncate">
                  {s.customer?.name || 'Cash Customer'}
                </span>
                <span className="font-mono font-bold text-t-primary tabular-nums shrink-0">
                  PKR {fmt(total)}
                </span>
              </div>
              <div className="flex items-center justify-between text-caption text-t-secondary">
                <span>{fmtDate(s.createdAt)}</span>
                <div className="flex items-center gap-2">
                  <span>Paid PKR {fmt(paid)}</span>
                  <HugeIcon icon={ArrowRight01Icon} size={14} tone="muted" />
                </div>
              </div>
            </div>
          );
        }}
      />
    </Card>
  );
}
