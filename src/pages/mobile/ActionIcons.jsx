export function SpinnerIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" className="kai-spin" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.6" />
      <path
        d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AddUnitsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
      <rect
        x="4"
        y="8"
        width="16"
        height="12"
        rx="3"
        stroke="currentColor"
        strokeWidth="2.1"
      />
      <path d="M4 12h16" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.55" />
      <g className="kai-drop">
        <path
          d="M12 3.5v6M9 6.5h6"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function ConfirmIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
      <path
        d="M5 12.5l4.5 4.5L19 7"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="kai-draw"
      />
    </svg>
  );
}

export function SaveDraftIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
      <path
        d="M6.5 19a4 4 0 0 1-.5-7.95A5.5 5.5 0 0 1 17 10a4.5 4.5 0 0 1 .5 8.98H6.5Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M12 10.5v5m0 0-2.5-2.4M12 15.5l2.5-2.4"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="kai-drop"
      />
    </svg>
  );
}

export function CancelIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" className="kai-turn" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function ChangeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" className="kai-swap" aria-hidden="true">
      <path
        d="M16 4l3.5 3.5L16 11M4.5 7.5h15"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 13l-3.5 3.5L8 20M19.5 16.5h-15"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Icon-only raised 3D button with accessible label and loading spinner state.
 */
export function IconActionButton({
  label,
  variant = 'neutral',
  loading = false,
  disabled = false,
  icon,
  className = '',
  onClick,
  type = 'button',
  form,
}) {
  return (
    <button
      type={type}
      form={form}
      aria-label={label}
      disabled={disabled || loading}
      onClick={(e) => {
        navigator.vibrate?.(6);
        onClick?.(e);
      }}
      className={`kai-btn kai-${variant} ${className}`}
    >
      {loading ? <SpinnerIcon /> : icon}
    </button>
  );
}
