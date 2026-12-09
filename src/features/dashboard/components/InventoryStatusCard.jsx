import { useMemo, useState } from 'react';
import {
  Add01Icon,
  AlertDiamondIcon,
  ArrowRight01Icon,
  Cancel01Icon,
  PackageIcon,
} from '@hugeicons/core-free-icons';
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button, Card, Label } from '../../../components/ui';
import { SegmentedControl } from '../../../components/shared/SegmentedControl';
import { EmptyState } from '../../../components/shared/EmptyState';
import { CoreChartTooltip } from '../../../components/shared/Charts';
import { HugeIcon } from '../../../components/icons/HugeIcon';

/**
 * Pure JSX Product Inventory status chart + low/out-of-stock drill-down card.
 */
export default function InventoryStatusCard({ data = {}, onNavigate }) {
  const { summary = {}, lowStockProducts = [], outOfStockProducts = [] } = data || {};
  const [activeTab, setActiveTab] = useState('low');

  const inStockCount = summary.inStock ?? 0;
  const lowStockCount = summary.lowStock ?? lowStockProducts.length;
  const outOfStockCount = summary.outOfStock ?? outOfStockProducts.length;
  const totalTracked = inStockCount + lowStockCount + outOfStockCount;

  const chartData = useMemo(
    () => [
      { label: 'In Stock', value: inStockCount, color: '#289A48' },
      { label: 'Low Stock', value: lowStockCount, color: '#D97706' },
      { label: 'Out of Stock', value: outOfStockCount, color: '#DC2626' },
    ],
    [inStockCount, lowStockCount, outOfStockCount]
  );

  const summaryTiles = [
    {
      key: 'inStock',
      label: 'In Stock',
      count: inStockCount,
      textCls: 'text-[#1E7B3A] dark:text-[#3DBE63]',
    },
    {
      key: 'lowStock',
      label: 'Low Stock',
      count: lowStockCount,
      textCls: 'text-[#B45309] dark:text-[#FBBF24]',
    },
    {
      key: 'outOfStock',
      label: 'Out of Stock',
      count: outOfStockCount,
      textCls: 'text-[#B91C1C] dark:text-[#F87171]',
    },
  ];

  const currentProducts = activeTab === 'low' ? lowStockProducts : outOfStockProducts;

  return (
    <Card
      title="Product Inventory"
      subtitle="Current stock distribution & replenishment queue"
      icon={PackageIcon}
      headContent={
        <Button
          variant="stroke"
          size="xs"
          iconRight={ArrowRight01Icon}
          onClick={() => onNavigate('/stock')}
        >
          Stock Manager
        </Button>
      }
      className="flex flex-col justify-between"
    >
      <div className="space-y-4">
        <div className="h-44 sm:h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 12, left: -16, bottom: 0 }} barSize={52}>
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fontWeight: 500, fill: 'var(--chart-axis)' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis hide />
              <Tooltip
                content={<CoreChartTooltip valueFormatter={(v) => `${Number(v || 0).toLocaleString()} products`} />}
                cursor={{ fill: 'var(--chart-grid)', opacity: 0.35 }}
              />
              <Bar dataKey="value" name="Products" radius={[10, 10, 4, 4]}>
                <LabelList
                  dataKey="value"
                  position="top"
                  formatter={(val) => Number(val || 0).toLocaleString()}
                  style={{ fontSize: 11, fontWeight: 700, fill: 'var(--t-secondary)' }}
                />
                {chartData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Summary Tiles */}
        <div className="grid grid-cols-3 gap-2.5">
          {summaryTiles.map((tile) => {
            const pct = totalTracked > 0 ? ((tile.count / totalTracked) * 100).toFixed(1) : '0';
            return (
              <div key={tile.key} className="rounded-2xl p-3 bg-b-surface1 border border-s-subtle">
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className={`text-[11px] font-semibold truncate ${tile.textCls}`}>{tile.label}</span>
                  <span className="text-[10px] font-mono text-t-tertiary tabular-nums">{pct}%</span>
                </div>
                <p className={`text-h6 font-mono font-bold tabular-nums ${tile.textCls}`}>
                  {Number(tile.count).toLocaleString()}
                </p>
              </div>
            );
          })}
        </div>

        {/* Filter + Queue */}
        <div className="space-y-3 pt-2 border-t border-s-subtle">
          <SegmentedControl
            value={activeTab}
            onChange={setActiveTab}
            className="w-full justify-between"
            items={[
              { id: 'low', label: 'Low Stock', icon: AlertDiamondIcon, count: lowStockCount },
              { id: 'out', label: 'Out of Stock', icon: Cancel01Icon, count: outOfStockCount },
            ]}
          />

          <div className="h-[310px] overflow-y-auto custom-scroll pr-1 space-y-2">
            {currentProducts.length === 0 ? (
              <EmptyState
                icon={PackageIcon}
                title={`No ${activeTab === 'low' ? 'low stock' : 'out of stock'} products`}
                description="All inventory SKUs in this category look healthy."
              />
            ) : (
              currentProducts.map((p, index) => {
                const isOut = activeTab === 'out' || (p.stock ?? 0) <= 0;
                return (
                  <button
                    key={p._id || index}
                    type="button"
                    onClick={() => onNavigate(`/products/${p._id}`)}
                    className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl bg-b-surface1 hover:bg-b-highlight/70 border border-s-subtle hover:border-s-highlight transition-colors group text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="size-6 rounded-lg bg-b-surface2 border border-s-subtle text-t-tertiary text-[11px] font-mono font-bold flex items-center justify-center shrink-0">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sub-title-2 font-semibold text-t-primary group-hover:text-primary-01 transition-colors truncate">
                          {p.name}
                        </p>
                        <div className="flex items-center gap-2 text-caption text-t-tertiary truncate mt-0.5">
                          {p.sku && <span className="font-mono">SKU: {p.sku}</span>}
                          {p.category && <span>• {p.category}</span>}
                          {p.price && <span>• PKR {Number(p.price).toLocaleString()}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Label variant={isOut ? 'red' : 'yellow'}>
                        {isOut ? `${p.stock ?? 0} left` : `${p.stock} left`}
                      </Label>
                      <HugeIcon icon={ArrowRight01Icon} size={15} tone="muted" />
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="pt-2 border-t border-s-subtle flex items-center justify-between text-caption text-t-secondary">
            <span>Need to restock inventory?</span>
            <button
              type="button"
              onClick={() => onNavigate('/stock')}
              className="inline-flex items-center gap-1 font-semibold text-primary-01 hover:underline cursor-pointer"
            >
              <span>Batch Add Stock</span>
              <HugeIcon icon={Add01Icon} size={13} tone="inherit" />
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}
