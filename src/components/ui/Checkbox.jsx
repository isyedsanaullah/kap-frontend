import { Tick02Icon } from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';

/**
 * Checkbox Control
 */
export function Checkbox({ checked = false, onChange, label, ariaLabel, disabled = false }) {
  return (
    <label className={`inline-flex items-center gap-2.5 select-none ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={ariaLabel || label}
        disabled={disabled}
        onClick={() => !disabled && onChange?.(!checked)}
        className={`flex items-center justify-center size-5 rounded-md border transition-all cursor-pointer ${
          checked
            ? 'bg-[var(--accent,var(--primary-01))] border-[var(--accent,var(--primary-01))] text-[var(--accent-fg,#fff)]'
            : 'bg-b-surface2 border-s-stroke2 hover:border-s-highlight'
        }`}
      >
        {checked && <HugeIcon icon={Tick02Icon} size={13} tone="inherit" />}
      </button>
      {label && <span className="text-body-2 text-t-primary">{label}</span>}
    </label>
  );
}

export default Checkbox;
