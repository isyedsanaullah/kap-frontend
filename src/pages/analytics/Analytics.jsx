// pages/analytics/Analytics.jsx
import { useCallback, useEffect, useState } from 'react';
import {
  AlertDiamondIcon,
  ChartHistogramIcon,
  Invoice01Icon,
  MoneyReceive01Icon,
  PackageIcon,
  RefreshIcon,
  UserGroupIcon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import ContentArea, { PageHeader } from '../../components/layout/ContentArea';
import { Button, Card, Label } from '../../components/ui';
import {
  AllocationDonutChart,
  ComparisonBarChart,
  TelemetryAreaChart,
  TrendLineChart,
} from '../../components/shared/Charts';
import { DataTable } from '../../components/shared/DataTable';
import { FullPageLoader } from '../../components/shared/Loaders';
import { SegmentedControl } from '../../components/shared/SegmentedControl';
import { StatStrip } from '../../components/shared/StatStrip';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const pct = (v) => `${(Number(v) || 0).toFixed(1)}%`;

const RANGES = [
  { value: 'hour', label: 'Last Hour' },
  { value: 'day', label: 'Last 24 Hrs' },
  { value: 'week', label: 'Last 7 Days' },
  { value: 'month', label: 'Last 30 Days' },
  { value: 'quarter', label: 'Last 90 Days' },
];

export default function Analytics() {
  const [range, setRange] = useState('month');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({});
  const [salesData, setSalesData] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [activePie, setActivePie] = useState(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, salesRes, custsRes] = await Promise.all([
        service.getDashboardStats({ period: range }),
        service.getSalesAnalytics({ period: range }),
        service.getCustomers(),
      ]);

      setStats(statsRes || {});
      const sales = Array.isArray(salesRes) ? salesRes : [];
      setSalesData(
        sales.map((r) => ({
          period: r._id,
          Sales: r.totalSales || 0,
          Paid: r.totalPaid || 0,
          Due: r.totalDue || 0,
          Orders: r.count || 0,
        }))
      );

      setCustomers(Array.isArray(custsRes?.customers) ? custsRes.customers : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  /* derived stats */
  const totalSales = stats.totalSalesValue || 0;
  const netProfit = stats.netProfit || 0;
  const totalDue = stats.totalDue || 0;
  const totalCost = stats.totalCost || 0;
  const profitMargin = stats.profitMargin || 0;
  const salesCount = stats.totalSalesCount || 0;
  const inventoryVal = stats.inventoryValue || 0;

  /* payment method pie — approximate from stats */
  const totalPaid = stats.totalPaid || 0;
  const cashApprox = Math.round(totalPaid * 0.45);
  const onlineApprox = totalPaid - cashApprox;
  const paymentPieData =
    totalPaid > 0
      ? [
          { name: 'Cash', value: cashApprox, color: 'var(--chart-1)' },
          { name: 'Online', value: onlineApprox, color: 'var(--chart-2)' },
        ]
      : [];

  /* top overdue customers */
  const topDue = [...customers]
    .filter((c) => (c.dueRemainings || 0) > 0)
    .sort((a, b) => b.dueRemainings - a.dueRemainings)
    .slice(0, 8);

  const maxDue = topDue[0]?.dueRemainings || 1;
  const activeRangeLabel = RANGES.find((r) => r.value === range)?.label || '';

  const primaryKpis = [
    {
      label: 'Total Revenue',
      value: `PKR ${fmt(totalSales)}`,
      icon: MoneyReceive01Icon,
      tone: 'brand',
    },
    {
      label: 'Net Profit',
      value: `PKR ${fmt(netProfit)}`,
      icon: ChartHistogramIcon,
      tone: 'success',
    },
    {
      label: 'Total Due',
      value: `PKR ${fmt(totalDue)}`,
      icon: AlertDiamondIcon,
      tone: totalDue > 0 ? 'warning' : 'success',
    },
    {
      label: 'Total Cost',
      value: `PKR ${fmt(totalCost)}`,
      subtitle: 'product cost',
      icon: Wallet01Icon,
      tone: 'default',
    },
  ];

  const secondaryKpis = [
    {
      label: 'Profit Margin',
      value: pct(profitMargin),
      subtitle: 'of revenue',
      icon: ChartHistogramIcon,
      tone: 'success',
    },
    {
      label: 'Total Orders',
      value: fmt(salesCount),
      icon: Invoice01Icon,
      tone: 'brand',
    },
    {
      label: 'Inventory Value',
      value: `PKR ${fmt(inventoryVal)}`,
      icon: PackageIcon,
      tone: 'brand',
    },
    {
      label: 'Avg Order Value',
      value: salesCount > 0 ? `PKR ${fmt(Math.round(totalSales / salesCount))}` : '—',
      subtitle: `${fmt(stats.totalCustomers || 0)} customers • ${fmt(stats.totalProducts || 0)} SKUs`,
      icon: UserGroupIcon,
      tone: 'default',
    },
  ];

  const dueColumns = [
    {
      key: 'rank',
      header: '#',
      render: (_, idx) => <span className="font-mono text-caption text-t-tertiary">{idx + 1}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (c) => (
        <div className="space-y-1.5 min-w-[200px]">
          <p className="font-semibold text-t-primary truncate">{c.name}</p>
          <div className="h-1.5 rounded-full bg-b-depth2 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#D97706] transition-all duration-500"
              style={{ width: `${(c.dueRemainings / Math.max(maxDue, 1)) * 100}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'due',
      header: 'Outstanding Due',
      align: 'right',
      render: (c) => (
        <Label variant="yellow">PKR {fmt(c.dueRemainings)}</Label>
      ),
    },
  ];

  return (
    <ContentArea maxWidthClass="max-w-7xl mx-auto">
      <PageHeader
        title="Analytics"
        subtitle={`${activeRangeLabel} • business performance & collections overview`}
        actions={
          <div className="flex flex-wrap items-center gap-2.5 max-w-full">
            <SegmentedControl
              items={RANGES}
              value={range}
              onChange={setRange}
              className="max-w-full"
            />
            <Button
              type="button"
              variant="stroke"
              size="sm"
              icon={RefreshIcon}
              loading={loading}
              onClick={fetchAll}
            >
              <span className="max-sm:hidden">Refresh</span>
            </Button>
          </div>
        }
      />

      {loading ? (
        <FullPageLoader label="Loading analytics data..." />
      ) : (
        <>
          <StatStrip items={primaryKpis} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <TelemetryAreaChart
              title="Sales & Collections Trend"
              subtitle="Billed revenue vs paid vs pending dues"
              data={salesData}
              xKey="period"
              series={[
                { key: 'Sales', name: 'Sales', color: 'var(--chart-1)' },
                { key: 'Paid', name: 'Paid', color: 'var(--chart-2)' },
                { key: 'Due', name: 'Due', color: 'var(--chart-3)' },
              ]}
              valueFormatter={(v) => `PKR ${fmt(v)}`}
              heightClass="h-60"
            />

            <ComparisonBarChart
              title="Revenue vs Collections by Period"
              subtitle="Period-by-period bar comparison"
              data={salesData}
              xKey="period"
              bars={[
                { key: 'Sales', name: 'Sales', color: 'var(--chart-1)' },
                { key: 'Paid', name: 'Paid', color: 'var(--chart-2)' },
                { key: 'Due', name: 'Due', color: 'var(--chart-3)' },
              ]}
              valueFormatter={(v) => `PKR ${fmt(v)}`}
              heightClass="h-60"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2">
              <TrendLineChart
                title="Order Count Over Time"
                subtitle="Invoice volume trend"
                data={salesData}
                xKey="period"
                lines={[{ key: 'Orders', name: 'Orders', color: 'var(--chart-5)' }]}
                valueFormatter={(v) => `${fmt(v)} orders`}
                heightClass="h-56"
              />
            </div>

            {paymentPieData.length === 0 ? (
              <Card title="Payment Methods" className="flex items-center justify-center min-h-[260px]">
                <p className="text-body-2 text-t-tertiary">No payment data in selected range</p>
              </Card>
            ) : (
              <AllocationDonutChart
                title="Payment Methods"
                data={paymentPieData}
                valueFormatter={(v) => `PKR ${fmt(v)}`}
                activeIndex={activePie}
                onSelectIndex={setActivePie}
              />
            )}
          </div>

          {topDue.length > 0 && (
            <Card
              title="Top Customers by Outstanding Due"
              subtitle="Accounts holding highest unpaid balances"
              icon={AlertDiamondIcon}
              noPadding
            >
              <DataTable
                columns={dueColumns}
                rows={topDue}
                rowKey={(c, idx) => c._id || idx}
                renderMobileCard={(c, idx) => (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sub-title-2 font-semibold text-t-primary truncate">
                        {idx + 1}. {c.name}
                      </span>
                      <Label variant="yellow">PKR {fmt(c.dueRemainings)}</Label>
                    </div>
                    <div className="h-1.5 rounded-full bg-b-depth2 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#D97706]"
                        style={{ width: `${(c.dueRemainings / Math.max(maxDue, 1)) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              />
            </Card>
          )}

          <StatStrip items={secondaryKpis} />
        </>
      )}
    </ContentArea>
  );
}
