import { ArrowUp01Icon, ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * Percentage Delta Pill Badge
 */
export function Percentage({ value = 0, className = '' }) {
  const num = Number(value) || 0;
  const isPositive = num >= 0;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold tabular-nums border ${
        isPositive
          ? 'bg-[#289A48]/10 text-[#1E7B3A] dark:text-[#3DBE63] border-[#289A48]/25'
          : 'bg-[#DC2626]/10 text-[#B91C1C] dark:text-[#F87171] border-[#DC2626]/25'
      } ${className}`.trim()}
    >
      <HugeIcon icon={isPositive ? ArrowUp01Icon : ArrowDown01Icon} size={12} tone="inherit" />
      {Math.abs(num)}%
    </span>
  );
}

export default Percentage;
