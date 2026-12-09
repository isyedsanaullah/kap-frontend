import { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { StatCardWithChart } from './StatCardWithChart';
import { CoreChartTooltip } from './Charts';

/**
 * TabsWithGraphs — Segmented KPI Stat Cards acting as interactive chart filter tabs.
 */
export default function TabsWithGraphs({
  cards = [],
  data = [],
  xKey = 'label',
  series = [],
  title = 'Performance Telemetry',
  subtitle = 'Click any metric card above to isolate its trend line',
  selectedCard: controlledCard,
  onCardSelect,
}) {
  const [internalCard, setInternalCard] = useState(null);
  const selectedCard = controlledCard !== undefined ? controlledCard : internalCard;

  const handleCardClick = (id) => {
    const next = selectedCard === id ? null : id;
    setInternalCard(next);
    onCardSelect?.(next);
  };

  const getOpacity = (key) => (selectedCard === null || selectedCard === key ? 1 : 0.2);

  return (
    <section aria-label="KPI Tabs with Telemetry Graph" className="card p-6 max-md:p-4 space-y-6">
      <div
        role="tablist"
        className="grid grid-cols-4 max-lg:grid-cols-2 max-sm:grid-cols-1 gap-2.5 p-2 rounded-4xl bg-b-depth2 border border-s-subtle"
      >
        {cards.map((tab) => (
          <StatCardWithChart
            key={tab.id}
            label={tab.label}
            value={tab.value}
            caption={tab.caption}
            delta={tab.delta}
            sparkline={tab.sparkline}
            isUpgrade={tab.isUpgrade !== false}
            isSelected={selectedCard === tab.id}
            onClick={() => handleCardClick(tab.id)}
          />
        ))}
      </div>

      <div role="tabpanel" className="pt-1">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 px-1">
          <div>
            <h3 className="text-h6 text-t-primary">{title}</h3>
            <p className="text-caption text-t-secondary mt-0.5">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-caption">
            {series.map((s) => (
              <span key={s.key} className="inline-flex items-center gap-1.5 text-t-secondary">
                <span className="size-2.5 rounded-full" style={{ background: s.color }} /> {s.name}
              </span>
            ))}
            {selectedCard && (
              <button
                type="button"
                onClick={() => handleCardClick(selectedCard)}
                className="px-3 py-1 rounded-full bg-b-surface1 border border-s-subtle text-[11px] font-semibold text-t-secondary hover:text-t-primary cursor-pointer"
              >
                Reset view
              </button>
            )}
          </div>
        </div>

        <div className="h-64 max-md:h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <defs>
                {series.map((s, idx) => (
                  <linearGradient key={s.key} id={`twgGrad-${idx}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} axisLine={false} tickLine={false} width={44} />
              <Tooltip content={<CoreChartTooltip />} />
              {series.map((s, idx) => (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.name}
                  stroke={s.color}
                  strokeOpacity={getOpacity(s.key)}
                  strokeWidth={selectedCard === s.key ? 3 : 2.25}
                  fill={`url(#twgGrad-${idx})`}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
