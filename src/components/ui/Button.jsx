import { HugeIcon } from '../icons/HugeIcon';

/**
 * Core 2.0 Pill & Circle Button Component
 * Variants: 'primary' | 'white' | 'gray' | 'stroke' | 'secondary' | 'ghost' | 'danger' | 'success'
 * Sizes: 'xs' | 'sm' | 'md' | 'lg'
 */
export function Button({
  className = '',
  icon,
  iconRight,
  children,
  variant = 'primary',
  size = 'md',
  isCircle = false,
  loading = false,
  fullWidth = false,
  disabled = false,
  type = 'button',
  ...props
}) {
  const sizeClass = isCircle
    ? size === 'sm'
      ? 'size-10 !px-0 rounded-full'
      : 'size-12 !px-0 rounded-full'
    : size === 'xs'
      ? 'h-8 px-3.5 rounded-2xl text-caption font-semibold gap-1.5'
      : size === 'sm'
        ? 'h-10 px-4.5 rounded-3xl text-caption font-semibold gap-2'
        : size === 'lg'
          ? 'h-13 px-8 rounded-3xl text-button gap-2.5'
          : 'h-12 px-6 rounded-3xl text-button gap-2';

  const variantClass =
    {
      primary: 'btn-primary border-transparent',
      white:
        'bg-b-surface2 border border-s-subtle text-t-secondary hover:text-t-primary hover:border-s-highlight shadow-widget',
      gray: 'bg-b-surface1 border border-transparent text-t-secondary hover:text-t-primary hover:shadow-widget',
      stroke: 'bg-transparent border border-s-stroke2 text-t-secondary hover:border-s-highlight hover:text-t-primary',
      secondary: 'bg-transparent border border-s-stroke2 text-t-secondary hover:border-s-highlight hover:text-t-primary',
      ghost: 'bg-transparent border border-transparent text-t-secondary hover:bg-b-highlight hover:text-t-primary',
      danger: 'bg-[#DC2626] border border-transparent text-white hover:opacity-90 shadow-widget',
      success:
        'bg-[#1E7B3A] dark:bg-[#3DBE63] border border-transparent text-white dark:text-[#101010] hover:opacity-90 shadow-widget',
    }[variant] || 'btn-primary border-transparent';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none select-none ${sizeClass} ${variantClass} ${
        fullWidth ? 'w-full' : ''
      } ${className}`.trim()}
      {...props}
    >
      {loading ? (
        <span className="size-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
      ) : (
        icon && <HugeIcon icon={icon} size={size === 'xs' ? 15 : 18} tone="inherit" />
      )}
      {children}
      {!loading && iconRight && <HugeIcon icon={iconRight} size={size === 'xs' ? 15 : 18} tone="inherit" />}
    </button>
  );
}

export default Button;
