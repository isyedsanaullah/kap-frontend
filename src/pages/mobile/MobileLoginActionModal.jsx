import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getAppPortalRoot } from '../../providers/themeContext';
import Icon from './MobileNotificationIcons';

/**
 * Calm frosted-glass action modal for LOGIN_ALERT notifications.
 * Options: Yes it's me, Revoke this device, Log out all other devices, Manage devices & password.
 */
export default function MobileLoginActionModal({
  item,
  deviceLabel,
  dateTimeLabel,
  accountName,
  confirmed = false,
  revoked = false,
  revoking = false,
  revokingAll = false,
  onConfirm,
  onRevoke,
  onRevokeAll,
  onOpenSettings,
  onClose,
}) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const portalRoot = getAppPortalRoot() || document.body;
  const hasSessionId = Boolean(item?.data?.sessionId);
  const busy = revoking || revokingAll;

  return createPortal(
    <div
      className="knc-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="knc-login-modal-title"
      onClick={busy ? undefined : onClose}
    >
      <div className="knc-modal" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="knc-login-modal-title" className="text-[17px] font-bold text-t-primary leading-tight">
              Login activity
            </h2>
            <p className="text-[12.5px] text-t-secondary mt-0.5">
              Choose an action for this sign-in
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            disabled={busy}
            onClick={onClose}
            className="knc-icon-btn shrink-0"
          >
            <Icon name="close" size={16} />
          </button>
        </div>

        {/* Plain, calm login details summary */}
        <div className="knc-modal-meta">
          {accountName && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] text-t-secondary">Account</span>
              <span className="text-[13px] font-semibold text-t-primary truncate">{accountName}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] text-t-secondary">Device</span>
            <span className="text-[13px] font-semibold text-t-primary text-right">{deviceLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] text-t-secondary">Time</span>
            <span className="text-[13px] font-semibold text-t-primary tabular-nums text-right">
              {dateTimeLabel}
            </span>
          </div>
          {item?.data?.ip && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] text-t-secondary">IP</span>
              <span className="text-[12.5px] font-medium text-t-secondary tabular-nums">
                {item.data.ip}
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-2 mt-4">
          <button
            type="button"
            disabled={busy || revoked}
            onClick={onConfirm}
            className="knc-modal-option"
          >
            <Icon name="shield" size={18} />
            <span className="flex-1 text-left">
              {confirmed ? "Confirmed — it's me" : "Yes, it's me"}
            </span>
          </button>

          <button
            type="button"
            disabled={busy || revoked}
            onClick={onRevoke}
            className="knc-modal-option knc-modal-option--danger"
          >
            <Icon
              name={revoking ? 'refresh' : 'revoke'}
              size={18}
              className={revoking ? 'kai-spin' : ''}
            />
            <span className="flex-1 text-left">
              {revoked
                ? 'Device revoked'
                : hasSessionId
                  ? 'Revoke this device'
                  : 'Open devices to revoke'}
            </span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onRevokeAll}
            className="knc-modal-option"
          >
            <Icon
              name={revokingAll ? 'refresh' : 'logoutAll'}
              size={18}
              className={revokingAll ? 'kai-spin' : ''}
            />
            <span className="flex-1 text-left">Log out all other devices</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onOpenSettings}
            className="knc-modal-option"
          >
            <Icon name="link" size={18} />
            <span className="flex-1 text-left">Manage devices &amp; password</span>
          </button>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className="knc-modal-cancel"
        >
          Cancel
        </button>
      </div>
    </div>,
    portalRoot
  );
}
