/**
 * Toggle Switch Control
 */
export function Switch({ checked = false, onChange, label, ariaLabel, disabled = false }) {
  return (
    <label className={`inline-flex items-center gap-3 select-none ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel || label}
        disabled={disabled}
        onClick={() => !disabled && onChange?.(!checked)}
        className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer p-1 ${
          checked ? 'bg-[var(--accent,var(--primary-01))]' : 'bg-b-depth2 border border-s-stroke2'
        }`}
      >
        <span
          className={`block size-5 rounded-full bg-white shadow-widget transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
      {label && <span className="text-body-2 text-t-primary font-medium">{label}</span>}
    </label>
  );
}

export default Switch;
