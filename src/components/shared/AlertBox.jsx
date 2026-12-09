import { AlertCircleIcon, CheckmarkCircle02Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * AlertBox — Highlighted Notice / Callout Box
 */
export function AlertBox({ title, description, variant = 'info', icon, action, className = '' }) {
  const styles =
    {
      info: 'bg-primary-01/8 border-primary-01/25 text-primary-01',
      success: 'bg-[#289A48]/10 border-[#289A48]/25 text-[#1E7B3A] dark:text-[#3DBE63]',
      warning: 'bg-[#F97316]/10 border-[#F97316]/25 text-[#B45309] dark:text-[#FB923C]',
      danger: 'bg-[#DC2626]/10 border-[#DC2626]/25 text-[#B91C1C] dark:text-[#F87171]',
    }[variant] || 'bg-primary-01/8 border-primary-01/25 text-primary-01';

  const resolvedIcon = icon || (variant === 'success' ? CheckmarkCircle02Icon : AlertCircleIcon);

  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4.5 rounded-3xl border ${styles} ${className}`.trim()}>
      <div className="flex items-start gap-3">
        <HugeIcon icon={resolvedIcon} size={20} tone="inherit" className="mt-0.5" />
        <div className="min-w-0">
          {title && <p className="text-sub-title-2 font-bold text-t-primary">{title}</p>}
          {description && <p className="text-caption text-t-secondary mt-0.5">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export default AlertBox;
