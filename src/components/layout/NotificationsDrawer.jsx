import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Cancel01Icon,
  Megaphone01Icon,
  Notification03Icon,
  Tick02Icon,
} from '@hugeicons/core-free-icons';
import { HugeIcon } from '../icons/HugeIcon';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { getAppPortalRoot } from '../../providers/themeContext';

/**
 * Right-Side Notifications Slide-Over Drawer wired to live notifications API
 */
export function NotificationsDrawer({
  open = false,
  onClose,
  items = [],
  loading = false,
  hideViewAll = false,
  onMarkRead,
  onMarkAllRead,
  onViewAll,
}) {
  const sheetId = useId();
  const onCloseRef = useRef(onClose);
  const closedByPopRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    closedByPopRef.current = false;
    window.history.pushState({ ...(window.history.state || {}), __kapSheet: sheetId }, '');

    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    const onPopState = () => {
      if (window.history.state?.__kapSheet !== sheetId) {
        closedByPopRef.current = true;
        onCloseRef.current?.();
      }
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onPopState);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPopState);
      if (!closedByPopRef.current && window.history.state?.__kapSheet === sheetId) {
        window.history.back();
      }
    };
  }, [open, sheetId]);

  if (!open) return null;
  const portalRoot = getAppPortalRoot();

  const content = (
    <div className="fixed inset-0 z-[105] flex justify-end" role="dialog" aria-modal="true" aria-label="Notifications">
      <div className="fixed inset-0 bg-b-surface1/75 backdrop-blur-xs animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 flex flex-col w-108 max-md:w-[calc(100vw-1.5rem)] m-3 rounded-4xl bg-b-surface2 border border-s-subtle shadow-dropdown overflow-hidden animate-slide-left">
        <div className="flex items-center justify-between h-20 px-6 border-b border-s-subtle shrink-0">
          <div className="flex items-center gap-2.5">
            <HugeIcon icon={Notification03Icon} size={20} active />
            <h3 className="text-h5 text-t-primary">Notifications</h3>
          </div>
          <div className="flex items-center gap-2">
            {items.some((n) => !n.isRead) && (
              <Button size="xs" variant="stroke" onClick={onMarkAllRead}>
                Mark all read
              </Button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="flex items-center justify-center size-10 rounded-full bg-b-surface1 text-t-secondary hover:text-t-primary cursor-pointer"
            >
              <HugeIcon icon={Cancel01Icon} size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-drawer-scrollbar">
          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : items.length === 0 ? (
            <p className="py-12 text-center text-body-2 text-t-secondary">No notifications right now.</p>
          ) : (
            items.map((n) => (
              <div
                key={n._id}
                className={`flex items-start gap-3.5 p-4 rounded-3xl border transition-all ${
                  n.isRead
                    ? 'border-transparent hover:bg-b-highlight'
                    : 'bg-[var(--accent-soft)]/50 border-[var(--accent)]/20'
                }`}
              >
                <div className="flex shrink-0 items-center justify-center size-10 rounded-full bg-b-surface1 border border-s-subtle">
                  <HugeIcon icon={Megaphone01Icon} size={18} active={!n.isRead} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-body-2 text-t-primary break-words">{n.message}</p>
                  <p className="mt-1 text-caption text-t-tertiary">
                    {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                  </p>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => onMarkRead?.(n._id)}
                    aria-label="Mark notification as read"
                    title="Mark as read"
                    className="flex items-center justify-center size-8 rounded-full bg-b-surface1 border border-s-subtle text-t-secondary hover:text-t-primary cursor-pointer shrink-0"
                  >
                    <HugeIcon icon={Tick02Icon} size={14} tone="inherit" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {!hideViewAll && (
          <div className="p-4 border-t border-s-subtle shrink-0">
            <Button variant="white" fullWidth onClick={onViewAll}>
              View all notifications
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  return portalRoot ? createPortal(content, portalRoot) : content;
}

export default NotificationsDrawer;
