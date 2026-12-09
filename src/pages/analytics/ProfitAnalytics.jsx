// src/pages/analytics/ProfitAnalytics.jsx
import { useCallback, useEffect, useState } from 'react';
import {
  AlertDiamondIcon,
  Calendar03Icon,
  ChartHistogramIcon,
  MoneyReceive01Icon,
  PackageIcon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import service from '../../api/service';
import ContentArea, { PageHeader } from '../../components/layout/ContentArea';
import { Button, Card, Label } from '../../components/ui';
import { AlertBox } from '../../components/shared/AlertBox';
import { ComparisonBarChart, TrendLineChart } from '../../components/shared/Charts';
import { DataTable } from '../../components/shared/DataTable';
import { EmptyState } from '../../components/shared/EmptyState';
import { FullPageLoader } from '../../components/shared/Loaders';
import { StatStrip } from '../../components/shared/StatStrip';

const fmt = (v) => (Number(v) || 0).toLocaleString();
const pct = (v) => `${(Number(v) || 0).toFixed(1)}%`;

const toDateStr = (d) => d.toISOString().split('T')[0];
const today = toDateStr(new Date());
const thirtyDaysAgo = toDateStr(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));

export default function ProfitAnalytics() {
  const [from, setFrom] = useState(thirtyDaysAgo);
  const [to, setTo] = useState(today);
  const [summary, setSummary] = useState(null);
  const [daily, setDaily] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!from || !to) return;
    setLoading(true);
    setError(null);
    try {
      const [profitRes, prodRes] = await Promise.all([
        service.getProfit({ fromDate: from, toDate: to }),
        service.getProductProfit({ fromDate: from, toDate: to, limit: 12 }),
      ]);
      setSummary(profitRes?.summary || null);
      setDaily(Array.isArray(profitRes?.dailyBreakdown) ? profitRes.dailyBreakdown : []);
      setProducts(Array.isArray(prodRes) ? prodRes : []);
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to load profit data');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const maxProd = products[0]?.totalProfit || 1;
  const cumulativeData = daily.reduce((acc, d) => {
    const prev = acc.length > 0 ? acc[acc.length - 1].cumProfit : 0;
    return [...acc, { ...d, cumProfit: prev + (d.profit || 0) }];
  }, []);

  const statItems = summary
    ? [
        {
          label: 'Total Revenue',
          value: `PKR ${fmt(summary.totalSales)}`,
          icon: MoneyReceive01Icon,
          tone: 'brand',
        },
        {
          label: 'Total Cost',
          value: `PKR ${fmt(summary.totalCost)}`,
          icon: Wallet01Icon,
          tone: 'warning',
        },
        {
          label: 'Net Profit',
          value: `PKR ${fmt(summary.totalProfit)}`,
          subtitle: summary.totalProfit >= 0 ? 'Profitable' : 'Loss',
          icon: ChartHistogramIcon,
          tone: summary.totalProfit >= 0 ? 'success' : 'danger',
        },
        {
          label: 'Profit Margin',
          value: pct(summary.profitMargin),
          icon: AlertDiamondIcon,
          tone: summary.profitMargin >= 20 ? 'success' : summary.profitMargin >= 0 ? 'warning' : 'danger',
        },
      ]
    : [];

  const productColumns = [
    {
      key: 'rank',
      header: '#',
      render: (_, idx) => <span className="font-mono text-caption text-t-tertiary">{idx + 1}</span>,
    },
    {
      key: 'name',
      header: 'Product',
      render: (p) => (
        <div className="space-y-1.5 min-w-[200px]">
          <p className="font-semibold text-t-primary truncate">{p.productName}</p>
          <div className="h-1.5 rounded-full bg-b-depth2 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#289A48] transition-all duration-500"
              style={{ width: `${Math.max((p.totalProfit / Math.max(maxProd, 1)) * 100, 0)}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'sold',
      header: 'Sold',
      align: 'right',
      render: (p) => <span className="font-mono text-t-secondary tabular-nums">{fmt(p.totalSold)}</span>,
    },
    {
      key: 'profit',
      header: 'Net Profit',
      align: 'right',
      render: (p) => (
        <span className="font-mono font-bold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
          PKR {fmt(p.totalProfit)}
        </span>
      ),
    },
    {
      key: 'margin',
      header: 'Margin',
      align: 'right',
      render: (p) => (
        <Label variant={p.profitMargin >= 20 ? 'green' : 'yellow'}>{pct(p.profitMargin)}</Label>
      ),
    },
  ];

  return (
    <ContentArea maxWidthClass="max-w-7xl mx-auto">
      <PageHeader
        title="Profit Analytics"
        subtitle="Detailed gross revenue, cost of goods, and margin breakdown"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 px-3.5 h-10 rounded-full bg-b-surface2 border border-s-subtle">
              <input
                type="date"
                aria-label="From date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                max={to}
                className="text-caption bg-transparent text-t-primary focus:outline-none"
              />
              <span className="text-t-tertiary">→</span>
              <input
                type="date"
                aria-label="To date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                min={from}
                max={today}
                className="text-caption bg-transparent text-t-primary focus:outline-none"
              />
            </div>
            <Button type="button" variant="primary" size="sm" icon={Calendar03Icon} onClick={load}>
              Apply
            </Button>
          </div>
        }
      />

      {error && <AlertBox variant="danger" title="Analytics Error" description={error} />}

      {loading ? (
        <FullPageLoader label="Calculating profit breakdown..." />
      ) : (
        <>
          {summary && <StatStrip items={statItems} />}

          {daily.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <ComparisonBarChart
                title="Daily Profit Breakdown"
                subtitle="Revenue vs cost vs profit per day"
                data={daily}
                xKey="date"
                bars={[
                  { key: 'sales', name: 'Revenue', color: 'var(--chart-1)' },
                  { key: 'cost', name: 'Cost', color: 'var(--chart-3)' },
                  { key: 'profit', name: 'Profit', color: 'var(--chart-2)' },
                ]}
                valueFormatter={(v) => `PKR ${fmt(v)}`}
              />

              <TrendLineChart
                title="Cumulative Profit Trend"
                subtitle="Running net profit over selected period"
                data={cumulativeData}
                xKey="date"
                lines={[{ key: 'cumProfit', name: 'Cumulative Profit', color: 'var(--chart-4)' }]}
                valueFormatter={(v) => `PKR ${fmt(v)}`}
              />
            </div>
          )}

          {products.length > 0 && (
            <Card title="Top Products by Profit" subtitle="Ranked by net contribution" icon={PackageIcon} noPadding>
              <DataTable
                columns={productColumns}
                rows={products}
                rowKey={(p, idx) => p._id || idx}
                renderMobileCard={(p, idx) => (
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sub-title-2 font-bold text-t-primary truncate">
                          {idx + 1}. {p.productName}
                        </p>
                        <p className="text-caption text-t-secondary">Sold: {fmt(p.totalSold)} units</p>
                      </div>
                      <Label variant={p.profitMargin >= 20 ? 'green' : 'yellow'}>{pct(p.profitMargin)}</Label>
                    </div>
                    <div className="flex items-center justify-between text-caption">
                      <span className="text-t-secondary">Net Profit</span>
                      <span className="font-mono font-bold text-[#1E7B3A] dark:text-[#3DBE63] tabular-nums">
                        PKR {fmt(p.totalProfit)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-b-depth2 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#289A48]"
                        style={{ width: `${Math.max((p.totalProfit / Math.max(maxProd, 1)) * 100, 0)}%` }}
                      />
                    </div>
                  </div>
                )}
              />
            </Card>
          )}

          {!summary && (
            <Card>
              <EmptyState
                icon={ChartHistogramIcon}
                title="No data found"
                description="No profit entries match the selected date range."
              />
            </Card>
          )}
        </>
      )}
    </ContentArea>
  );
}
