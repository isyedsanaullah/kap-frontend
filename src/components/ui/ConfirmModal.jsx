import { AlertCircleIcon, Delete02Icon } from '@hugeicons/core-free-icons';
import { CenteredModal } from './Modal';
import { Button } from './Button';

/**
 * Confirmation Modal (replaces native window.confirm / alert dialogs)
 */
export function ConfirmModal({
  open = false,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  subtitle,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  children,
}) {
  const isDanger = variant === 'danger';

  return (
    <CenteredModal
      open={open}
      onClose={loading ? undefined : onClose}
      title={title}
      subtitle={subtitle}
      icon={isDanger ? Delete02Icon : AlertCircleIcon}
      tone={isDanger ? 'danger' : 'accent'}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="stroke" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={isDanger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {message && <p className="text-body-2 text-t-secondary leading-relaxed">{message}</p>}
      {children}
    </CenteredModal>
  );
}

export default ConfirmModal;
