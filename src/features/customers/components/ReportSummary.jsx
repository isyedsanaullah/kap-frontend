import { Label } from '../../../components/ui';

const fmtPkr = (v) => `PKR ${Number(v || 0).toLocaleString()}`;

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';

/**
 * Pure JSX report preview summary (KPI tiles, counts, mini sales table).
 */
export default function ReportSummary({ report, filterLabel }) {
  if (!report) return null;

  const sales = report.sales || [];
  const totalDue = report.summary?.totalDue || 0;

  return (
    <div className="space-y-4">
      <p className="text-caption font-semibold text-t-tertiary uppercase tracking-wider">
        Report Preview — {filterLabel}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl p-3.5 bg-b-surface1 border border-s-subtle text-center">
          <p className="text-sub-title-1 font-bold text-primary-01 tabular-nums">
            {fmtPkr(report.summary?.totalSales)}
          </p>
          <p className="text-caption text-t-secondary mt-0.5">Total Billed</p>
        </div>
        <div className="rounded-2xl p-3.5 bg-b-surface1 border border-s-subtle text-center">
          <p className="text-sub-title-1 font-bold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
            {fmtPkr(report.summary?.totalPaid)}
          </p>
          <p className="text-caption text-t-secondary mt-0.5">Total Received</p>
        </div>
        <div className="rounded-2xl p-3.5 bg-b-surface1 border border-s-subtle text-center">
          <p
            className={`text-sub-title-1 font-bold tabular-nums ${
              totalDue > 0 ? 'text-[#B91C1C] dark:text-[#F87171]' : 'text-[#1E7B3A] dark:text-[#3DBE63]'
            }`}
          >
            {fmtPkr(totalDue)}
          </p>
          <p className="text-caption text-t-secondary mt-0.5">Outstanding Due</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 px-1">
        <Label variant="blue">{report.summary?.saleCount || 0} invoices</Label>
        <Label variant="green">{report.summary?.paymentCount || 0} payment batches</Label>
      </div>

      {sales.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-s-subtle bg-b-surface1">
          <table className="w-full text-caption border-collapse">
            <thead>
              <tr className="border-b border-s-subtle bg-b-depth2/60 text-t-tertiary uppercase tracking-wider">
                <th className="text-left px-3.5 py-2.5 font-semibold">Invoice</th>
                <th className="text-left px-3.5 py-2.5 font-semibold">Date</th>
                <th className="text-right px-3.5 py-2.5 font-semibold">Total</th>
                <th className="text-right px-3.5 py-2.5 font-semibold">Paid</th>
                <th className="text-right px-3.5 py-2.5 font-semibold">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-s-subtle">
              {sales.slice(0, 8).map((s, idx) => (
                <tr key={s._id || idx} className="hover:bg-b-highlight/60 transition-colors">
                  <td className="px-3.5 py-2.5 font-mono text-t-primary">
                    {s.invoiceId || s.invoiceNumber || s._id?.toString().slice(-6).toUpperCase()}
                  </td>
                  <td className="px-3.5 py-2.5 text-t-secondary whitespace-nowrap">
                    {fmtDate(s.createdAt)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-semibold text-t-primary tabular-nums whitespace-nowrap">
                    {fmtPkr(s.totalAmount)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums whitespace-nowrap">
                    {fmtPkr(s.paidAmount)}
                  </td>
                  <td
                    className={`px-3.5 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap ${
                      (s.dueAmount || 0) > 0
                        ? 'text-[#B91C1C] dark:text-[#F87171]'
                        : 'text-[#1E7B3A] dark:text-[#3DBE63]'
                    }`}
                  >
                    {fmtPkr(s.dueAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {sales.length > 8 && (
            <p className="text-center text-caption text-t-tertiary py-2.5 border-t border-s-subtle">
              + {sales.length - 8} more invoices in PDF
            </p>
          )}
        </div>
      )}
    </div>
  );
}
