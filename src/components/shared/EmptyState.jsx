import { Search01Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { Button } from '../ui/Button';

/**
 * Standardized Empty State Card / Section
 */
export function EmptyState({
  icon = Search01Icon,
  title = 'No records found',
  description = 'Try clearing your search term or resetting active filters.',
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div className={`py-14 px-4 text-center ${className}`.trim()}>
      <div className="mx-auto mb-3 flex items-center justify-center size-12 rounded-2xl bg-b-surface1 text-t-tertiary border border-s-subtle">
        <HugeIcon icon={icon} size={24} tone="muted" />
      </div>
      <p className="text-sub-title-1 font-bold text-t-primary">{title}</p>
      {description && <p className="mt-1 text-body-2 text-t-secondary max-w-sm mx-auto">{description}</p>}
      {actionLabel && onAction && (
        <Button variant="stroke" size="sm" className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export default EmptyState;
