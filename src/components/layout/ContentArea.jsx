import { ArrowLeft01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * Standardized Page Header with optional Breadcrumbs, Title, Subtitle, and Action Slot.
 */
export function PageHeader({
  breadcrumbs = [],
  title,
  subtitle,
  actions,
  onNavigate,
  className = '',
}) {
  return (
    <div className={`space-y-3 ${className}`.trim()}>
      {breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-caption font-semibold text-t-secondary">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <span key={crumb.label} className="inline-flex items-center gap-2 min-w-0">
                {idx > 0 && <span className="text-t-tertiary">/</span>}
                {isLast || !crumb.href ? (
                  <span className="text-t-primary truncate max-w-xs">{crumb.label}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate?.(crumb.href)}
                    className="inline-flex items-center gap-1.5 hover:text-[var(--accent-text,var(--primary-01))] transition-colors cursor-pointer"
                  >
                    {idx === 0 && <HugeIcon icon={ArrowLeft01Icon} size={14} tone="inherit" />}
                    <span>{crumb.label}</span>
                  </button>
                )}
              </span>
            );
          })}
        </nav>
      )}

      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
          <div className="min-w-0">
            {title && <h2 className="text-h4 max-md:text-h5 text-t-primary truncate">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-body-2 text-t-secondary">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
        </div>
      )}
    </div>
  );
}

/**
 * Main Content Container inside AppShell
 */
export default function ContentArea({ children, className = '', maxWidthClass = '' }) {
  return <div className={`w-full space-y-5 animate-fade-in ${maxWidthClass} ${className}`.trim()}>{children}</div>;
}
