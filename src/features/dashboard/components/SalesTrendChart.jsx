import { TelemetryAreaChart } from '../../../components/shared/Charts';

const fmt = (v) => `PKR ${(Number(v) || 0).toLocaleString()}`;

/**
 * Pure JSX Sales Trend area chart backed by Core 2.0 chart tokens.
 */
export default function SalesTrendChart({ chartData = [], rangeLabel = '' }) {
  if (!chartData.length) return null;

  return (
    <TelemetryAreaChart
      title="Sales Trend"
      subtitle={`Total Sales vs. Collections for ${rangeLabel}`}
      data={chartData}
      xKey="period"
      series={[
        { key: 'Sales', name: 'Sales', color: 'var(--chart-1)' },
        { key: 'Paid', name: 'Paid', color: 'var(--chart-2)' },
      ]}
      valueFormatter={fmt}
      heightClass="h-64 max-md:h-52"
    />
  );
}
