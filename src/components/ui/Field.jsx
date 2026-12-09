import { Tick02Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * Pill Input / Rounded Textarea Field
 */
export function Field({
  label,
  innerLabel,
  textarea = false,
  icon,
  validated = false,
  error,
  helperText,
  required,
  className = '',
  ...props
}) {
  return (
    <div className={`${innerLabel ? 'pt-1.5' : ''} ${className}`.trim()}>
      {label && !innerLabel && (
        <label className="flex items-center mb-2 text-button text-t-primary">
          <span>
            {label}
            {required && <span className="text-[#DC2626] ml-0.5">*</span>}
          </span>
        </label>
      )}
      <div className="relative">
        {innerLabel && !label && (
          <span className="absolute -top-2.5 left-5 z-2 px-1.5 bg-b-surface2 text-caption text-t-secondary pointer-events-none">
            {innerLabel}
          </span>
        )}
        {icon && !textarea && (
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">
            <HugeIcon icon={icon} size={18} />
          </span>
        )}
        {textarea ? (
          <textarea
            required={required}
            className={`w-full min-h-26 px-4.5 py-3.5 bg-b-surface2 border rounded-3xl text-body-2 text-t-primary outline-none transition-all resize-y hover:border-s-highlight focus:border-s-focus focus:shadow-input-typing placeholder:text-t-tertiary ${
              error ? 'border-[#DC2626]' : 'border-s-stroke2'
            }`}
            {...props}
          />
        ) : (
          <input
            required={required}
            className={`w-full h-12 px-4.5 bg-b-surface2 border rounded-full text-body-2 text-t-primary outline-none transition-all hover:border-s-highlight focus:border-s-focus focus:shadow-input-typing placeholder:text-t-tertiary ${
              error ? 'border-[#DC2626]' : 'border-s-stroke2'
            } ${icon ? 'pl-11' : ''} ${validated ? 'pr-11' : ''}`}
            {...props}
          />
        )}
        {validated && (
          <span className="absolute top-1/2 right-4 -translate-y-1/2">
            <HugeIcon icon={Tick02Icon} size={18} tone="success" />
          </span>
        )}
      </div>
      {error && <p className="mt-1.5 text-caption text-[#DC2626] dark:text-[#F87171]">{error}</p>}
      {!error && helperText && <p className="mt-1.5 text-caption text-t-secondary">{helperText}</p>}
    </div>
  );
}

export default Field;
