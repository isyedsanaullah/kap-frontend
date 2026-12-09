import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

export function CoreChartTooltip({ active, payload, label, valueFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-2xl border border-s-stroke2 bg-b-surface2 p-3 text-caption shadow-depth min-w-40">
      {label && <p className="mb-1.5 font-semibold text-t-primary border-b border-s-subtle pb-1">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-t-secondary">
              <span className="size-2.5 rounded-full shrink-0" style={{ background: entry.color || entry.payload?.color }} />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono font-bold tabular-nums text-t-primary">
              {valueFormatter ? valueFormatter(entry.value, entry) : entry.value?.toLocaleString?.() ?? entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Multi-Series Gradient Area Chart
 */
export function TelemetryAreaChart({
  title,
  subtitle,
  data = [],
  xKey = 'label',
  series = [],
  valueFormatter,
  heightClass = 'h-64 max-md:h-52',
}) {
  return (
    <div className="card p-6 max-md:p-4 space-y-4">
      {(title || series.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            {title && <h3 className="text-h6 text-t-primary">{title}</h3>}
            {subtitle && <p className="text-caption text-t-secondary mt-0.5">{subtitle}</p>}
          </div>
          {series.length > 0 && (
            <div className="flex flex-wrap items-center gap-4 text-caption font-semibold">
              {series.map((s) => (
                <span key={s.key} className="flex items-center gap-1.5 text-t-secondary">
                  <span className="size-2.5 rounded-full" style={{ background: s.color }} /> {s.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className={`${heightClass} w-full`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
            <defs>
              {series.map((s, idx) => (
                <linearGradient key={s.key} id={`coreAreaGrad-${idx}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={s.color} stopOpacity={0.32} />
                  <stop offset="95%" stopColor={s.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} axisLine={false} tickLine={false} />
            <Tooltip content={<CoreChartTooltip valueFormatter={valueFormatter} />} />
            {series.map((s, idx) => (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.name}
                stroke={s.color}
                strokeWidth={2.25}
                fill={`url(#coreAreaGrad-${idx})`}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/**
 * Grouped Comparison Bar Chart
 */
export function ComparisonBarChart({
  title,
  subtitle,
  data = [],
  xKey = 'label',
  bars = [],
  valueFormatter,
  heightClass = 'h-60',
}) {
  return (
    <div className="card p-6 max-md:p-4 space-y-4">
      {(title || subtitle) && (
        <div>
          {title && <h3 className="text-h6 text-t-primary">{title}</h3>}
          {subtitle && <p className="text-caption text-t-secondary mt-0.5">{subtitle}</p>}
        </div>
      )}
      <div className={`${heightClass} w-full`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} axisLine={false} tickLine={false} />
            <Tooltip content={<CoreChartTooltip valueFormatter={valueFormatter} />} />
            {bars.map((b) => (
              <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color} radius={[8, 8, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/**
 * Trend Line Chart
 */
export function TrendLineChart({
  title,
  subtitle,
  data = [],
  xKey = 'label',
  lines = [],
  valueFormatter,
  heightClass = 'h-60',
}) {
  return (
    <div className="card p-6 max-md:p-4 space-y-4">
      {(title || subtitle) && (
        <div>
          {title && <h3 className="text-h6 text-t-primary">{title}</h3>}
          {subtitle && <p className="text-caption text-t-secondary mt-0.5">{subtitle}</p>}
        </div>
      )}
      <div className={`${heightClass} w-full`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} axisLine={false} tickLine={false} />
            <Tooltip content={<CoreChartTooltip valueFormatter={valueFormatter} />} />
            {lines.map((l) => (
              <Line key={l.key} type="monotone" dataKey={l.key} name={l.name} stroke={l.color} strokeWidth={2.5} dot={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/**
 * Allocation Donut Chart
 */
export function AllocationDonutChart({
  title = 'Distribution',
  data = [],
  valueFormatter,
  onSelectIndex,
  activeIndex = null,
}) {
  return (
    <div className="card p-6 max-md:p-4 space-y-4">
      <h3 className="text-h6 text-t-primary">{title}</h3>
      <div className="h-56 w-full flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={56}
              outerRadius={84}
              paddingAngle={4}
              onClick={(_, idx) => onSelectIndex?.(idx === activeIndex ? null : idx)}
            >
              {data.map((entry, idx) => (
                <Cell
                  key={idx}
                  fill={entry.color}
                  opacity={activeIndex === null || activeIndex === idx ? 1 : 0.35}
                  className={onSelectIndex ? 'cursor-pointer' : ''}
                />
              ))}
            </Pie>
            <Tooltip content={<CoreChartTooltip valueFormatter={valueFormatter} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 text-caption">
        {data.map((d, idx) => (
          <button
            key={d.name || idx}
            type="button"
            onClick={() => onSelectIndex?.(idx === activeIndex ? null : idx)}
            className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
              activeIndex === idx ? 'text-t-primary font-bold' : 'text-t-secondary'
            }`}
          >
            <span className="size-2.5 rounded-full shrink-0" style={{ background: d.color }} />
            <span className="truncate max-w-36">{d.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
