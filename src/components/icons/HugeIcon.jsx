import { HugeiconsIcon } from '@hugeicons/react';
import { DashboardSquare01Icon } from '@hugeicons/core-free-icons';
import { ICON_REGISTRY } from './iconRegistry';

const TONE_CLASSES = {
  default: 'text-t-secondary group-hover:text-t-primary',
  primary: 'text-t-primary',
  muted: 'text-t-tertiary',
  accent: 'text-[var(--accent,var(--primary-01))]',
  brand: 'text-primary-01',
  success: 'text-[#1E7B3A] dark:text-[#3DBE63]',
  danger: 'text-[#B91C1C] dark:text-[#F87171]',
  warning: 'text-[#B45309] dark:text-[#FB923C]',
  inverse: 'text-white dark:text-[#101010]',
  inherit: '!text-current',
};

/**
 * HugeIcon — Unified Hugeicons wrapper with automatic theme & state colour adjustment.
 */
export function HugeIcon({
  icon,
  name,
  size = 20,
  strokeWidth = 1.65,
  active = false,
  tone = 'default',
  className = '',
  ...props
}) {
  const resolvedIcon = icon || (name ? ICON_REGISTRY[name] : null) || DashboardSquare01Icon;
  const resolvedTone = active ? 'accent' : tone;
  const toneClass = TONE_CLASSES[resolvedTone] || TONE_CLASSES.default;

  return (
    <HugeiconsIcon
      icon={resolvedIcon}
      size={size}
      strokeWidth={strokeWidth}
      className={`shrink-0 transition-colors ${toneClass} ${className}`.trim()}
      {...props}
    />
  );
}

/**
 * IconBadge — Rounded container for icons adapting background & border across themes.
 */
export function IconBadge({
  icon,
  name,
  size = 20,
  variant = 'surface',
  active = false,
  className = '',
}) {
  const variantClasses =
    {
      surface: active
        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent)]/30'
        : 'bg-b-surface1 text-t-secondary border-s-subtle group-hover:text-t-primary',
      accent: 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent)]/25',
      success: 'bg-[#289A48]/12 text-[#1E7B3A] dark:text-[#3DBE63] border-[#289A48]/25',
      danger: 'bg-[#DC2626]/12 text-[#B91C1C] dark:text-[#F87171] border-[#DC2626]/25',
      warning: 'bg-[#F97316]/12 text-[#B45309] dark:text-[#FB923C] border-[#F97316]/25',
    }[variant] || 'bg-b-surface1 text-t-secondary border-s-subtle';

  return (
    <span
      className={`inline-flex items-center justify-center size-10 rounded-2xl border shrink-0 transition-colors ${variantClasses} ${className}`.trim()}
    >
      <HugeIcon icon={icon} name={name} size={size} tone="inherit" className="!text-current" />
    </span>
  );
}

export default HugeIcon;
