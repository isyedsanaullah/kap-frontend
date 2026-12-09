import { ResponsiveContainer, LineChart, Line } from 'recharts';
import { Percentage } from './Percentage';

/**
 * StatCardWithChart — Interactive KPI Tab Card with Recharts Sparkline & Tint
 */
export function StatCardWithChart({
  id,
  label,
  value,
  caption,
  delta,
  sparkline = [],
  isUpgrade = true,
  isSelected = false,
  onClick,
  className = '',
}) {
  return (
    <div
      id={id}
      role={onClick ? 'tab' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-selected={onClick ? isSelected : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      className={`group relative flex items-center justify-between gap-3 p-4.5 max-xl:p-3.5 rounded-3xl border transition-all duration-200 select-none ${
        onClick ? 'cursor-pointer' : ''
      } ${
        isUpgrade
          ? 'bg-[#289A48]/[0.05] border-[#289A48]/20 hover:bg-[#289A48]/[0.09] dark:bg-[#3DBE63]/[0.08] dark:border-[#3DBE63]/30'
          : 'bg-[#DC2626]/[0.05] border-[#DC2626]/20 hover:bg-[#DC2626]/[0.09] dark:bg-[#F87171]/[0.08] dark:border-[#F87171]/30'
      } ${
        isSelected ? 'ring-2 ring-[var(--accent,var(--primary-01))] shadow-depth-toggle !bg-b-surface2' : ''
      } ${className}`.trim()}
    >
      <div className="min-w-0 flex-1">
        <span className="text-sub-title-2 text-t-secondary truncate block font-medium">{label}</span>
        <div className="mt-1 text-h4 max-xl:text-h5 font-mono font-bold tabular-nums text-t-primary leading-tight truncate">
          {value}
        </div>
        {caption && <span className="mt-1 text-caption text-t-tertiary truncate block">{caption}</span>}
      </div>

      {(typeof delta === 'number' || sparkline.length > 0) && (
        <div className="flex flex-col items-end justify-between gap-1.5 shrink-0 w-24 max-sm:w-20">
          {typeof delta === 'number' && <Percentage value={delta} />}
          {sparkline.length > 0 && (
            <div className="h-8 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkline} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
                  <Line
                    type="monotone"
                    dataKey="val"
                    stroke={isUpgrade ? 'var(--primary-02)' : 'var(--primary-03)'}
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default StatCardWithChart;
