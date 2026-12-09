import { HugeIcon } from '../icons/HugeIcon';

/**
 * Core 2.0 Surface Card Container
 */
export function Card({
  title,
  subtitle,
  icon,
  headContent,
  noPadding = false,
  className = '',
  children,
  ...rest
}) {
  const hasHeader = Boolean(title || subtitle || headContent || icon);

  return (
    <div className={`card ${noPadding ? '!p-0 overflow-hidden' : 'p-6 max-md:p-4'} ${className}`.trim()} {...rest}>
      {hasHeader && (
        <div className={`flex flex-wrap items-center justify-between gap-3 ${noPadding ? 'px-6 pt-5 pb-3 max-md:px-4' : 'mb-4'}`}>
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div className="flex items-center justify-center size-10 rounded-2xl bg-b-surface1 border border-s-subtle shrink-0">
                <HugeIcon icon={icon} size={20} tone="primary" />
              </div>
            )}
            <div className="min-w-0">
              {title && <h3 className="text-h6 text-t-primary truncate">{title}</h3>}
              {subtitle && <p className="text-caption text-t-secondary truncate mt-0.5">{subtitle}</p>}
            </div>
          </div>
          {headContent && <div className="flex items-center gap-2 shrink-0">{headContent}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

export default Card;
