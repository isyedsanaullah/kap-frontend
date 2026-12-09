/**
 * StatCardWithoutChart — Capacity / Quota / Metric Box with Optional Progress Bar
 */
export function StatCardWithoutChart({
  label,
  value,
  max,
  unit = '',
  caption,
  color = 'blue',
  className = '',
}) {
  const numValue = Number(value) || 0;
  const numMax = Number(max) || 0;
  const percent = numMax > 0 ? Math.min(100, Math.round((numValue / numMax) * 100)) : null;

  const palette =
    {
      blue: { bar: 'bg-primary-01', badge: 'bg-primary-01/10 text-primary-01 border-primary-01/20' },
      emerald: {
        bar: 'bg-[#289A48]',
        badge: 'bg-[#289A48]/10 text-[#1E7B3A] dark:text-[#3DBE63] border-[#289A48]/25',
      },
      purple: {
        bar: 'bg-[#4F46E5]',
        badge: 'bg-[#4F46E5]/10 text-[#4F46E5] dark:text-[#818CF8] border-[#4F46E5]/25',
      },
      amber: {
        bar: 'bg-[#D97706]',
        badge: 'bg-[#D97706]/10 text-[#B45309] dark:text-[#FBBF24] border-[#D97706]/25',
      },
      red: {
        bar: 'bg-[#DC2626]',
        badge: 'bg-[#DC2626]/10 text-[#B91C1C] dark:text-[#F87171] border-[#DC2626]/25',
      },
    }[color] || { bar: 'bg-primary-01', badge: 'bg-primary-01/10 text-primary-01 border-primary-01/20' };

  return (
    <div
      className={`group flex flex-col justify-between p-5 max-md:p-4 rounded-3xl bg-b-surface2 border border-s-subtle shadow-widget hover:border-s-highlight transition-all ${className}`.trim()}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-caption font-semibold text-t-secondary uppercase tracking-wider truncate">
          {label}
        </span>
        {percent !== null && (
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border tabular-nums ${palette.badge}`}>
            {percent}%
          </span>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-2 flex-wrap">
        <span className="text-h4 max-md:text-h5 font-mono font-bold tabular-nums text-t-primary leading-tight">
          {typeof value === 'number' ? value.toLocaleString() : value}
          {unit && <span className="text-body-2 font-normal text-t-tertiary ml-1">{unit}</span>}
        </span>
        {numMax > 0 && <span className="text-caption font-mono text-t-tertiary">/ {numMax.toLocaleString()}</span>}
      </div>

      <div className="mt-3.5 space-y-1.5">
        {percent !== null && (
          <div className="w-full h-1.5 rounded-full bg-b-depth2 border border-s-subtle overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-500 ${palette.bar}`} style={{ width: `${percent}%` }} />
          </div>
        )}
        {caption && <p className="text-[11px] text-t-tertiary truncate">{caption}</p>}
      </div>
    </div>
  );
}

export default StatCardWithoutChart;
